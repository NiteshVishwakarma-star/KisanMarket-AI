'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CloudSun,
  MapPin,
  Search,
  Droplets,
  Wind,
  Thermometer,
  AlertTriangle,
  RefreshCw,
  Sprout,
  Navigation,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import SourceFreshnessPanel from '@/components/SourceFreshnessPanel';
import FarmerFeedbackWidget from '@/components/FarmerFeedbackWidget';
import { saveData, getData } from '@/lib/indexedDB';

const WEATHER_CACHE_KEY = 'kisanai_weather_last_report';

const POPULAR_CITIES = ['Pune', 'Nashik', 'Nagpur', 'Indore', 'Ludhiana', 'Patna'];

const COPY = {
  en: {
    title: 'Weather Intelligence & Farm Advisory',
    subtitle: 'Local weather conditions, rainfall risk, wind alerts, and cautious agricultural planning guidance.',
    searchPlaceholder: 'Search city or district (e.g. Nashik, Indore)...',
    searchBtn: 'Check Weather',
    useGps: 'Use Current GPS',
    humidity: 'Humidity',
    wind: 'Wind Speed',
    rainProb: 'Rain Probability',
    feelsLike: 'Feels Like',
    alertsTitle: 'Active Weather Alerts',
    noAlerts: 'No severe weather warnings detected for this window.',
    advisoryTitle: 'Cautious Farming Advisory',
    forecastTitle: '5-Day Forecast',
    unavailableTitle: 'Weather Service Unavailable',
  },
  hi: {
    title: 'मौसम पूर्वानुमान एवं कृषि सलाह',
    subtitle: 'स्थानीय मौसम, बारिश की संभावना, हवा की गति और खेती के लिए सावधानीपूर्ण सलाह।',
    searchPlaceholder: 'शहर या जिला लिखें (जैसे नासिक, इंदौर)...',
    searchBtn: 'मौसम देखें',
    useGps: 'GPS लोकेशन चुनें',
    humidity: 'नमी (आर्द्रता)',
    wind: 'हवा की गति',
    rainProb: 'बारिश की संभावना',
    feelsLike: 'महसूस तापमान',
    alertsTitle: 'मौसम चेतावनियां',
    noAlerts: 'इस अवधि के लिए कोई गंभीर मौसम चेतावनी नहीं है।',
    advisoryTitle: 'कृषि कार्य सलाह',
    forecastTitle: '5 दिन का पूर्वानुमान',
    unavailableTitle: 'मौसम सेवा उपलब्ध नहीं है',
  },
  mr: {
    title: 'हवामान अंदाज आणि कृषी सल्ला',
    subtitle: 'स्थानिक हवामान, पावसाची शक्यता, वाऱ्याचा वेग आणि शेती नियोजनासाठी सुरक्षित मार्गदर्शन.',
    searchPlaceholder: 'शहर किंवा जिल्हा शोधा (उदा. नाशिक, पुणे)...',
    searchBtn: 'हवामान पहा',
    useGps: 'सध्याचे GPS स्थान',
    humidity: 'आर्द्रता',
    wind: 'वाऱ्याचा वेग',
    rainProb: 'पावसाची शक्यता',
    feelsLike: 'जाणवणारे तापमान',
    alertsTitle: 'हवामान सतर्कता',
    noAlerts: 'सध्या कोणताही गंभीर हवामान इशारा नाही.',
    advisoryTitle: 'शेतीसाठी व्यावहारिक सल्ला',
    forecastTitle: '५ दिवसांचा अंदाज',
    unavailableTitle: 'हवामान सेवा सध्या उपलब्ध नाही',
  },
};

export default function WeatherPage() {
  const { language } = useLanguage();
  const c = COPY[language] || COPY.en;

  const [cityInput, setCityInput] = useState('Pune');
  const [weather, setWeather] = useState(null);
  const [meta, setMeta] = useState({
    source: 'OpenWeatherMap API',
    isStale: false,
    cachedAt: null,
    warning: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const loadWeather = useCallback(
    async ({ city, lat, lon }) => {
      setLoading(true);
      setError(null);
      setOfflineFallback(false);

      const params = new URLSearchParams({ lang: language || 'en' });
      if (lat !== undefined && lon !== undefined) {
        params.set('lat', String(lat));
        params.set('lon', String(lon));
      } else {
        params.set('city', city || 'Pune');
      }

      try {
        const res = await fetch(`/api/weather?${params.toString()}`, { cache: 'no-store' });
        const rawText = await res.text();
        let json = null;
        try {
          json = rawText ? JSON.parse(rawText) : null;
        } catch {
          json = null;
        }
        if (!res.ok || !json?.weather) {
          const err = new Error(json?.error || `Live weather is unavailable right now (HTTP ${res.status}).`);
          err.code = json?.code || 'WEATHER_UNAVAILABLE';
          throw err;
        }

        setWeather(json.weather);
        setMeta({
          source: json.meta?.source || json.weather.source,
          isStale: Boolean(json.meta?.isStale),
          cachedAt: json.meta?.cachedAt || json.weather.updatedAt,
          warning: json.meta?.warning || '',
        });
        await saveData(WEATHER_CACHE_KEY, json.weather, 6 * 60 * 60 * 1000).catch(() => {});
      } catch (err) {
        const nonCacheableCodes = new Set([
          'WEATHER_PROVIDER_UNCONFIGURED',
          'WEATHER_PROVIDER_AUTH_FAILED',
          'WEATHER_PROVIDER_RATE_LIMITED',
          'WEATHER_LOCATION_NOT_FOUND',
          'WEATHER_INVALID_QUERY',
        ]);
        const cached = !nonCacheableCodes.has(err?.code)
          ? await getData(WEATHER_CACHE_KEY).catch(() => null)
          : null;
        const matchesRequestedCity =
          cached &&
          (!city ||
            String(cached.locationName || '')
              .toLowerCase()
              .includes(String(city).trim().toLowerCase()));

        if (cached && matchesRequestedCity) {
          setWeather(cached);
          setOfflineFallback(true);
          setMeta({
            source: cached.source || 'Cached Weather Snapshot',
            isStale: true,
            cachedAt: cached.updatedAt,
            warning: err?.message || 'Showing last saved weather report because live service is unreachable.',
          });
        } else {
          setWeather(null);
          setMeta({
            source: 'OpenWeatherMap API',
            isStale: false,
            cachedAt: null,
            warning: '',
          });
          setError(err?.message || 'Unable to load weather report.');
        }
      } finally {
        setLoading(false);
      }
    },
    [language]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadWeather({ city: 'Pune' });
    }, 0);
    return () => clearTimeout(id);
  }, [loadWeather]);

  const handleCitySubmit = (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    loadWeather({ city: cityInput.trim() });
  };

  const handleUseGps = () => {
    if (!navigator?.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {
        setError('Location permission denied or unavailable. Please search your district by name.');
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            {c.title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">{c.subtitle}</p>
        </header>

        {/* Location Search Controls */}
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3">
          <form onSubmit={handleCitySubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {c.searchBtn}
            </button>
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-sm font-semibold text-foreground"
            >
              <Navigation className="h-4 w-4 text-emerald-600" />
              {c.useGps}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {POPULAR_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityInput(city);
                  loadWeather({ city });
                }}
                className="px-3 py-1 rounded-full border border-border text-xs font-medium bg-background hover:bg-muted text-foreground"
              >
                {city}
              </button>
            ))}
          </div>
        </section>

        <SourceFreshnessPanel
          source={meta.source}
          lastUpdated={meta.cachedAt}
          latestDataDate={
            weather?.updatedAt
              ? new Date(weather.updatedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })
              : null
          }
          availability={error ? 'unavailable' : offlineFallback ? 'offline' : meta.isStale ? 'cached' : 'live'}
          isStale={meta.isStale || offlineFallback}
          staleMessage={meta.warning}
        />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-52 rounded-2xl border border-border bg-card animate-pulse" />
            <div className="h-52 rounded-2xl border border-border bg-card animate-pulse" />
          </div>
        ) : error && !weather ? (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-6 text-center space-y-3">
            <AlertTriangle className="h-8 w-8 text-amber-600 mx-auto" />
            <h2 className="text-lg font-bold text-foreground">{c.unavailableTitle}</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto">{error}</p>
            <button
              type="button"
              onClick={() => loadWeather({ city: cityInput || 'Pune' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        ) : weather ? (
          <>
            {/* Current Weather Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                    <MapPin className="h-4 w-4 text-emerald-600" />
                    <span>{weather.locationName}</span>
                  </div>
                  <CloudSun className="h-6 w-6 text-amber-500" />
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-black text-foreground">
                    {weather.current.temperature}°C
                  </span>
                  <span className="text-sm capitalize text-muted-foreground font-medium">
                    {weather.current.condition}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/60 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-blue-500" />
                    <div>
                      <div className="text-muted-foreground text-xs">{c.humidity}</div>
                      <div className="font-bold text-foreground">{weather.current.humidity}%</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wind className="h-4 w-4 text-emerald-600" />
                    <div>
                      <div className="text-muted-foreground text-xs">{c.wind}</div>
                      <div className="font-bold text-foreground">{weather.current.windSpeedKmh} km/h</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CloudSun className="h-4 w-4 text-sky-500" />
                    <div>
                      <div className="text-muted-foreground text-xs">{c.rainProb}</div>
                      <div className="font-bold text-foreground">{weather.current.rainProbability}%</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-orange-500" />
                    <div>
                      <div className="text-muted-foreground text-xs">{c.feelsLike}</div>
                      <div className="font-bold text-foreground">{weather.current.feelsLike}°C</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cautious Advisory & Alerts */}
              <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold text-foreground">{c.advisoryTitle}</h2>
                </div>
                <p className="text-sm sm:text-base text-foreground leading-relaxed bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                  {weather.agriculturalGuidance}
                </p>

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-foreground">{c.alertsTitle}</h3>
                  {weather.alerts && weather.alerts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {weather.alerts.map((al) => (
                        <div
                          key={al.id}
                          className={`rounded-xl border p-3 text-xs sm:text-sm ${
                            al.severity === 'high'
                              ? 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                              : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                          }`}
                        >
                          <div className="font-bold">{al.title}</div>
                          <p className="mt-1 opacity-90">{al.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm text-muted-foreground">{c.noAlerts}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 5-Day Forecast */}
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-foreground">{c.forecastTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {(weather.forecast || []).map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-border bg-background p-4 space-y-2"
                  >
                    <div className="text-xs font-bold text-muted-foreground">{day.dayName}</div>
                    <div className="text-base font-bold text-foreground">{day.condition}</div>
                    <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {day.low}°C – {day.high}°C
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <div>Rain: {day.rainProbability}%</div>
                      <div>Humidity: {day.humidity}% • Wind: {day.windSpeedKmh} km/h</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        <FarmerFeedbackWidget feature="weather" />
      </div>
    </div>
  );
}
