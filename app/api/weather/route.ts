import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { getCachedValue, setCachedValue } from '@/lib/cache/serverCache';
import { logApiEvent, sanitizePromptInput, sanitizeText, toPublicError } from '@/lib/security/sanitize';
import { normalizeLanguage, SupportedLanguage } from '@/lib/security/schemas';

class OpenWeatherUpstreamError extends Error {
  status: number;
  code: string;
  allowStaleFallback: boolean;

  constructor(message: string, status: number, code: string, allowStaleFallback = true) {
    super(message);
    this.name = 'OpenWeatherUpstreamError';
    this.status = status;
    this.code = code;
    this.allowStaleFallback = allowStaleFallback;
  }
}

function redactSecretParams(value: unknown): string {
  const raw = value instanceof Error ? value.message : String(value ?? '');
  return raw.replace(/appid=[^&\s]+/gi, 'appid=[REDACTED]');
}

function formatLocalDateKey(unixSec: number, tzOffsetSec: number): string {
  return new Date((unixSec + tzOffsetSec) * 1000).toISOString().split('T')[0];
}

function formatLocalClock(unixSec: number, tzOffsetSec: number, locale: string): string {
  return new Date((unixSec + tzOffsetSec) * 1000).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  });
}

function classifyOpenWeatherHttpError(httpStatus: number, stage: string, city?: string): OpenWeatherUpstreamError {
  if (httpStatus === 401) {
    return new OpenWeatherUpstreamError(
      'Live weather provider authentication failed (OpenWeather API key is invalid or not yet activated). Please verify OPENWEATHER_API_KEY.',
      503,
      'WEATHER_PROVIDER_AUTH_FAILED',
      false
    );
  }
  if (httpStatus === 429) {
    return new OpenWeatherUpstreamError(
      'Live weather provider rate limit reached. Please retry after a few minutes.',
      429,
      'WEATHER_PROVIDER_RATE_LIMITED',
      false
    );
  }
  if (httpStatus === 404) {
    return new OpenWeatherUpstreamError(
      city ? `Location "${city}" not found.` : 'Weather data not found for the requested location.',
      404,
      'WEATHER_LOCATION_NOT_FOUND',
      false
    );
  }
  return new OpenWeatherUpstreamError(
    `Live weather provider ${stage} request failed (HTTP ${httpStatus}). Please try again later.`,
    502,
    'WEATHER_PROVIDER_UNAVAILABLE',
    true
  );
}

function normalizeUpstreamException(error: unknown): OpenWeatherUpstreamError {
  if (error instanceof OpenWeatherUpstreamError) {
    return error;
  }
  const msg = redactSecretParams(error).toLowerCase();
  const isAbortOrTimeout =
    (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('aborted');
  if (isAbortOrTimeout) {
    return new OpenWeatherUpstreamError(
      'Live weather provider request timed out. Please try again shortly.',
      504,
      'WEATHER_PROVIDER_TIMEOUT',
      true
    );
  }
  return new OpenWeatherUpstreamError(
    'Unable to reach the live weather provider due to a network or upstream error. Please try again later.',
    502,
    'WEATHER_PROVIDER_NETWORK_ERROR',
    true
  );
}

const CACHE_TTL_MS = 15 * 60 * 1000;

export interface WeatherForecastDay {
  date: string;
  dayName: string;
  condition: string;
  high: number;
  low: number;
  humidity: number;
  windSpeedKmh: number;
  rainProbability: number;
}

export interface WeatherAlertItem {
  id: string;
  severity: 'info' | 'warning' | 'high';
  title: string;
  message: string;
}

export interface WeatherPayload {
  locationName: string;
  coordinates: { lat: number; lon: number };
  current: {
    temperature: number;
    feelsLike: number;
    condition: string;
    humidity: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    pressure: number;
    visibilityKm: number;
    rainProbability: number;
    sunrise: string;
    sunset: string;
  };
  forecast: WeatherForecastDay[];
  alerts: WeatherAlertItem[];
  agriculturalGuidance: string;
  guidanceSource: 'gemini_advisory' | 'weather_rules';
  source: string;
  updatedAt: string;
}

function toLegacyWeatherData(payload: WeatherPayload) {
  return {
    location: payload.locationName,
    temperatureC: payload.current.temperature,
    condition: payload.current.condition,
    humidityPercent: payload.current.humidity,
    rainProbabilityPercent: payload.current.rainProbability,
    windSpeedKmh: payload.current.windSpeedKmh,
    advisory: payload.agriculturalGuidance,
  };
}

function deriveWeatherAlerts(
  temp: number,
  humidity: number,
  windSpeedKmh: number,
  maxRainProb: number,
  lang: SupportedLanguage
): WeatherAlertItem[] {
  const alerts: WeatherAlertItem[] = [];

  if (temp >= 38) {
    alerts.push({
      id: 'heat-stress',
      severity: 'high',
      title: lang === 'hi' ? 'अधिक तापमान चेतावनी' : lang === 'mr' ? 'उच्च तापमान सतर्कता' : 'High Heat Alert',
      message:
        lang === 'hi'
          ? 'तापमान 38°C से ऊपर है। सुबह जल्दी या शाम को सिंचाई करें और नमी बचाएं।'
          : lang === 'mr'
          ? 'तापमान ३८°C पेक्षा जास्त आहे. सकाळी लवकर किंवा संध्याकाळी सिंचन करा.'
          : 'Temperature exceeds 38°C. Prefer early morning or evening irrigation and apply light mulching where suitable.',
    });
  }

  if (maxRainProb >= 60) {
    alerts.push({
      id: 'rain-likely',
      severity: 'warning',
      title: lang === 'hi' ? 'बारिश की संभावना अधिक' : lang === 'mr' ? 'पावसाची उच्च शक्यता' : 'High Rain Probability',
      message:
        lang === 'hi'
          ? `अगले 24-48 घंटों में बारिश की ${Math.round(maxRainProb)}% संभावना है। छिड़काव और खुले में अनाज सुखाने से बचें।`
          : lang === 'mr'
          ? `पुढील २४-४८ तासांत ${Math.round(maxRainProb)}% पावसाची शक्यता आहे. फवारणी पुढे ढकला आणि धान्य झाकून ठेवा.`
          : `Rain probability reaches ${Math.round(maxRainProb)}% in forecast. Postpone spraying and protect harvested produce.`,
    });
  }

  if (windSpeedKmh >= 30) {
    alerts.push({
      id: 'high-wind',
      severity: 'warning',
      title: lang === 'hi' ? 'तेज हवा चेतावनी' : lang === 'mr' ? 'वेगवान वाऱ्याचा इशारा' : 'Strong Wind Caution',
      message:
        lang === 'hi'
          ? 'तेज हवा में कीटनाशक या खाद का छिड़काव न करें और कमजोर पौधों को सहारा दें।'
          : lang === 'mr'
          ? 'वेगवान वाऱ्यात फवारणी टाळा आणि उंच/नाजूक पिकांना आधार द्या.'
          : 'Avoid foliar spraying in windy conditions to prevent drift, and check staking for tall crops.',
    });
  }

  if (humidity >= 85) {
    alerts.push({
      id: 'high-humidity',
      severity: 'info',
      title: lang === 'hi' ? 'अधिक आर्द्रता' : lang === 'mr' ? 'जास्त आर्द्रता' : 'Elevated Humidity',
      message:
        lang === 'hi'
          ? 'अधिक नमी में फफूंद जनित रोगों के लक्षणों के लिए खेत का नियमित निरीक्षण करें।'
          : lang === 'mr'
          ? 'जास्त आर्द्रतेमुळे बुरशीजन्य रोगांची लक्षणे दिसताहेत का याची नियमित पाहणी करा.'
          : 'High humidity increases fungal risk; inspect foliage for spots or mildew and ensure field drainage.',
    });
  }

  return alerts;
}

function buildCautiousRuleGuidance(
  payload: Omit<WeatherPayload, 'agriculturalGuidance' | 'guidanceSource'>,
  lang: SupportedLanguage
): string {
  const { temperature, humidity, windSpeedKmh, rainProbability } = payload.current;
  if (lang === 'hi') {
    const sprayNote =
      rainProbability >= 50 || windSpeedKmh >= 20
        ? 'बारिश या तेज हवा की स्थिति में छिड़काव टालें।'
        : 'सुबह शांत मौसम में हल्का खेत निरीक्षण और आवश्यक कार्य किए जा सकते हैं।';
    const irrigationNote =
      rainProbability >= 60
        ? 'आसन्न बारिश की संभावना देखते हुए सिंचाई रोककर मिट्टी की नमी जांचें।'
        : temperature >= 35
        ? 'अधिक गर्मी में वाष्पीकरण कम करने हेतु सुबह या शाम सिंचाई करें।'
        : 'फसल की अवस्था और मिट्टी की नमी के अनुसार सामान्य सिंचाई रखें।';
    return `${irrigationNote} ${sprayNote} (वर्तमान तापमान ${temperature}°C, आर्द्रता ${humidity}%)। फसल विशेष निर्णय के लिए स्थानीय कृषि सलाह से पुष्टि करें।`;
  }

  if (lang === 'mr') {
    const sprayNote =
      rainProbability >= 50 || windSpeedKmh >= 20
        ? 'पाऊस किंवा वेगवान वाऱ्याची शक्यता असल्याने फवारणी पुढे ढकला.'
        : 'शांत वाऱ्यात सकाळच्या वेळेत पिकाची पाहणी करणे योग्य राहील.';
    const irrigationNote =
      rainProbability >= 60
        ? 'पावसाची शक्यता लक्षात घेता सिंचन तात्पुरते थांबवा आणि निचरा तपासा.'
        : temperature >= 35
        ? 'जास्त तापमानात बाष्पीभवन कमी ठेवण्यासाठी सकाळी लवकर किंवा संध्याकाळी पाणी द्या.'
        : 'जमिनीतील ओलावा पाहून नियमित पाणी व्यवस्थापन ठेवा.';
    return `${irrigationNote} ${sprayNote} (सध्या ${temperature}°C, आर्द्रता ${humidity}%). स्थानिक कृषी अधिकाऱ्यांच्या सल्ल्यानुसार निर्णय घ्या.`;
  }

  const sprayAdvice =
    rainProbability >= 50 || windSpeedKmh >= 20
      ? 'Avoid spraying during high rain chance or wind.'
      : 'Calm intervals are generally better for routine field inspection.';
  const irrigationAdvice =
    rainProbability >= 60
      ? 'Check soil moisture and pause irrigation if rain is imminent, ensuring field drainage channels are clear.'
      : temperature >= 35
      ? 'Schedule irrigation in early morning or late evening to reduce evaporation stress.'
      : 'Continue checking topsoil moisture before scheduling irrigation.';
  return `${irrigationAdvice} ${sprayAdvice} (Observed: ${temperature}°C, ${humidity}% humidity). Always verify critical crop actions with local extension advisories.`;
}

async function maybeGetGeminiGuidance(
  payload: Omit<WeatherPayload, 'agriculturalGuidance' | 'guidanceSource'>,
  lang: SupportedLanguage
): Promise<{ text: string; source: 'gemini_advisory' | 'weather_rules' }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return { text: buildCautiousRuleGuidance(payload, lang), source: 'weather_rules' };
  }

  const langMap: Record<SupportedLanguage, string> = {
    en: 'English',
    hi: 'Hindi',
    mr: 'Marathi',
    gu: 'Gujarati',
    ml: 'Malayalam',
  };

  const prompt = `Provide a cautious, practical 70-95 word farming advisory in ${langMap[lang]} based ONLY on these observed weather metrics. Do NOT invent extra weather values, chemical dosages, or yield guarantees.

Location: ${sanitizePromptInput(payload.locationName, 80)}
Current: ${payload.current.temperature}°C, ${payload.current.condition}, Humidity ${payload.current.humidity}%, Wind ${payload.current.windSpeedKmh} km/h, Rain probability ${payload.current.rainProbability}%
Next 3 days: ${payload.forecast
    .slice(0, 3)
    .map((d) => `${d.dayName}: ${d.condition} (${d.low}-${d.high}°C, Rain ${d.rainProbability}%)`)
    .join('; ')}`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const res = await model.generateContent(prompt);
    const text = sanitizeText(res.response.text(), 700);
    if (text) {
      return { text, source: 'gemini_advisory' };
    }
  } catch (error) {
    logApiEvent('warn', '/api/weather', 'Gemini weather advisory fallback', {
      error: toPublicError(error, 'advisory_fallback'),
    });
  }

  return { text: buildCautiousRuleGuidance(payload, lang), source: 'weather_rules' };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'weather',
    limit: 40,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { searchParams } = new URL(request.url);
  const lang = normalizeLanguage(searchParams.get('lang'));
  const city = sanitizeText(searchParams.get('city') || searchParams.get('location'), 80);
  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');
  const includeAdvice = searchParams.get('advice') !== 'false';

  const lat = latParam !== null && latParam.trim() !== '' ? Number(latParam) : NaN;
  const lon = lonParam !== null && lonParam.trim() !== '' ? Number(lonParam) : NaN;

  const hasCoords =
    Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  if (!hasCoords && !city) {
    return NextResponse.json(
      {
        success: false,
        error: 'Provide a valid city/location name or latitude/longitude coordinates.',
        code: 'WEATHER_INVALID_QUERY',
      },
      { status: 400 }
    );
  }

  let resolvedLat = lat;
  let resolvedLon = lon;

  const cacheKey = hasCoords
    ? `weather:${resolvedLat.toFixed(2)}:${resolvedLon.toFixed(2)}:${lang}:${includeAdvice}`
    : `weather:city:${city.toLowerCase()}:${lang}:${includeAdvice}`;

  const freshCache = getCachedValue<WeatherPayload>(cacheKey, false);
  if (freshCache.hit && freshCache.value) {
    return NextResponse.json(
      {
        success: true,
        data: toLegacyWeatherData(freshCache.value),
        weather: freshCache.value,
        meta: {
          cached: true,
          isStale: false,
          cachedAt: new Date(freshCache.cachedAt!).toISOString(),
          expiresAt: new Date(freshCache.expiresAt!).toISOString(),
          source: freshCache.source,
        },
      },
      { status: 200 }
    );
  }

  const openWeatherKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!openWeatherKey) {
    return NextResponse.json(
      {
        success: false,
        error: 'Live weather provider is not configured on this server (missing OPENWEATHER_API_KEY).',
        code: 'WEATHER_PROVIDER_UNCONFIGURED',
        configured: false,
      },
      { status: 503 }
    );
  }

  try {
    let resolvedName = city;
    if (!hasCoords && city) {
      const geoRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${openWeatherKey}`,
        { signal: AbortSignal.timeout(10000) }
      );
      if (!geoRes.ok) {
        throw classifyOpenWeatherHttpError(geoRes.status, 'geocoding', city);
      }
      const geoList = (await geoRes.json()) as Array<{ name: string; country: string; state?: string; lat: number; lon: number }>;
      if (!Array.isArray(geoList) || geoList.length === 0) {
        throw classifyOpenWeatherHttpError(404, 'geocoding', city);
      }
      resolvedLat = geoList[0].lat;
      resolvedLon = geoList[0].lon;
      resolvedName = [geoList[0].name, geoList[0].state, geoList[0].country].filter(Boolean).join(', ');
    }

    const owLang = lang === 'hi' ? 'hi' : 'en';
    const [currentRes, forecastRes] = await Promise.all([
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${resolvedLat}&lon=${resolvedLon}&appid=${openWeatherKey}&units=metric&lang=${owLang}`,
        { signal: AbortSignal.timeout(10000) }
      ),
      fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${resolvedLat}&lon=${resolvedLon}&appid=${openWeatherKey}&units=metric&lang=${owLang}`,
        { signal: AbortSignal.timeout(10000) }
      ),
    ]);

    if (!currentRes.ok) {
      throw classifyOpenWeatherHttpError(currentRes.status, 'current weather', city);
    }
    if (!forecastRes.ok) {
      throw classifyOpenWeatherHttpError(forecastRes.status, 'forecast', city);
    }

    const currentJson = await currentRes.json();
    const forecastJson = await forecastRes.json();

    if (!currentJson?.main || !Number.isFinite(Number(currentJson.main.temp))) {
      throw new OpenWeatherUpstreamError(
        'Live weather provider returned an incomplete response. Please try again later.',
        502,
        'WEATHER_INVALID_UPSTREAM_PAYLOAD',
        true
      );
    }

    const tzOffsetSec = Number(currentJson.timezone ?? forecastJson.city?.timezone ?? 19800);
    const byDate = new Map<
      string,
      { temps: number[]; conditions: string[]; humidity: number[]; wind: number[]; rain: number[] }
    >();

    for (const item of forecastJson.list || []) {
      const dateStr = formatLocalDateKey(Number(item.dt ?? 0), tzOffsetSec);
      if (!byDate.has(dateStr)) {
        byDate.set(dateStr, { temps: [], conditions: [], humidity: [], wind: [], rain: [] });
      }
      const entry = byDate.get(dateStr)!;
      entry.temps.push(Number(item.main?.temp ?? 0));
      entry.conditions.push(String(item.weather?.[0]?.main || 'Clear'));
      entry.humidity.push(Number(item.main?.humidity ?? 0));
      entry.wind.push(Number(item.wind?.speed ?? 0) * 3.6);
      entry.rain.push(Number(item.pop ?? 0) * 100);
    }

    const locale = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
    const forecastDays: WeatherForecastDay[] = Array.from(byDate.entries())
      .slice(0, 5)
      .map(([dateStr, agg]) => {
        const freq = new Map<string, number>();
        for (const c of agg.conditions) freq.set(c, (freq.get(c) || 0) + 1);
        const topCondition =
          Array.from(freq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Clear';

        return {
          date: dateStr,
          dayName: new Date(`${dateStr}T00:00:00Z`).toLocaleDateString(locale, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          }),
          condition: topCondition,
          high: Math.round(Math.max(...agg.temps)),
          low: Math.round(Math.min(...agg.temps)),
          humidity: Math.round(agg.humidity.reduce((s, n) => s + n, 0) / agg.humidity.length),
          windSpeedKmh: Math.round(agg.wind.reduce((s, n) => s + n, 0) / agg.wind.length),
          rainProbability: Math.round(Math.max(...agg.rain)),
        };
      });

    const firstRainProb = forecastDays[0]?.rainProbability ?? 0;
    const maxForecastRainProb = Math.max(firstRainProb, ...forecastDays.slice(0, 2).map((d) => d.rainProbability));
    const currentTemp = Math.round(Number(currentJson.main.temp));
    const currentHumidity = Number(currentJson.main?.humidity ?? 0);
    const currentWindKmh = Math.round(Number(currentJson.wind?.speed ?? 0) * 3.6);

    const basePayload: Omit<WeatherPayload, 'agriculturalGuidance' | 'guidanceSource'> = {
      locationName:
        resolvedName ||
        [currentJson.name, currentJson.sys?.country].filter(Boolean).join(', ') ||
        `${resolvedLat.toFixed(2)}°N, ${resolvedLon.toFixed(2)}°E`,
      coordinates: { lat: resolvedLat, lon: resolvedLon },
      current: {
        temperature: currentTemp,
        feelsLike: Math.round(Number(currentJson.main?.feels_like ?? currentTemp)),
        condition: String(currentJson.weather?.[0]?.description || currentJson.weather?.[0]?.main || 'Unknown'),
        humidity: currentHumidity,
        windSpeedKmh: currentWindKmh,
        windDirectionDeg: Number(currentJson.wind?.deg ?? 0),
        pressure: Number(currentJson.main?.pressure ?? 0),
        visibilityKm: Number(((Number(currentJson.visibility ?? 0)) / 1000).toFixed(1)),
        rainProbability: firstRainProb,
        sunrise: currentJson.sys?.sunrise
          ? formatLocalClock(Number(currentJson.sys.sunrise), tzOffsetSec, locale)
          : '—',
        sunset: currentJson.sys?.sunset
          ? formatLocalClock(Number(currentJson.sys.sunset), tzOffsetSec, locale)
          : '—',
      },
      forecast: forecastDays,
      alerts: deriveWeatherAlerts(currentTemp, currentHumidity, currentWindKmh, maxForecastRainProb, lang),
      source: 'OpenWeatherMap API',
      updatedAt: new Date().toISOString(),
    };

    const advice = includeAdvice
      ? await maybeGetGeminiGuidance(basePayload, lang)
      : { text: buildCautiousRuleGuidance(basePayload, lang), source: 'weather_rules' as const };

    const fullPayload: WeatherPayload = {
      ...basePayload,
      agriculturalGuidance: advice.text,
      guidanceSource: advice.source,
    };

    const record = setCachedValue(cacheKey, fullPayload, CACHE_TTL_MS, 'OpenWeatherMap API');

    return NextResponse.json(
      {
        success: true,
        data: toLegacyWeatherData(fullPayload),
        weather: fullPayload,
        meta: {
          cached: false,
          isStale: false,
          cachedAt: new Date(record.cachedAt).toISOString(),
          expiresAt: new Date(record.expiresAt).toISOString(),
          source: record.source,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    const normalized = normalizeUpstreamException(error);
    logApiEvent('error', '/api/weather', 'Weather fetch error', {
      code: normalized.code,
      status: normalized.status,
      error: redactSecretParams(toPublicError(normalized, normalized.code)),
    });

    if (normalized.allowStaleFallback) {
      const staleCache = getCachedValue<WeatherPayload>(cacheKey, true);
      if (staleCache.hit && staleCache.value) {
        return NextResponse.json(
          {
            success: true,
            data: toLegacyWeatherData(staleCache.value),
            weather: staleCache.value,
            meta: {
              cached: true,
              isStale: true,
              cachedAt: new Date(staleCache.cachedAt!).toISOString(),
              expiresAt: new Date(staleCache.expiresAt!).toISOString(),
              source: staleCache.source,
              warning: 'Live weather request failed. Showing last cached data which may be outdated.',
            },
          },
          { status: 200 }
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: normalized.message,
        code: normalized.code,
      },
      { status: normalized.status }
    );
  }
}
