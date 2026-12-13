import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { logApiEvent, sanitizePromptInput, sanitizeText, toPublicError } from '@/lib/security/sanitize';
import { enforceAdvisorySafetyText, normalizeLanguage, SupportedLanguage } from '@/lib/security/schemas';

const FALLBACK_MESSAGES: Record<SupportedLanguage, string> = {
  en: 'Kisan Credit Card (KCC) provides crop and allied farming credit at subsidized interest rates through banks and cooperative societies. Visit your nearest bank branch or JanSamarth portal (jansamarth.in) with Aadhaar and land records.',
  hi: 'किसान क्रेडिट कार्ड (KCC) के माध्यम से बैंकों और सहकारी समितियों द्वारा सस्ती दरों पर फसल ऋण मिलता है। आधार कार्ड व भूमि अभिलेख के साथ नजदीकी बैंक शाखा या जनसमर्थ पोर्टल (jansamarth.in) पर संपर्क करें।',
  mr: 'किसान क्रेडिट कार्ड (KCC) द्वारे बँका व सहकारी संस्थांमार्फत सवलतीच्या दरात पीक कर्ज मिळते. आधार कार्ड व ७/१२ उताऱ्यासह जवळच्या बँकेत किंवा जनसमर्थ पोर्टलवर (jansamarth.in) संपर्क साधा.',
  gu: 'કિસાન ક્રેડિટ કાર્ડ (KCC) દ્વારા બેંકો મારફતે સસ્તા દરે પાક ધિરાણ મળે છે. આધાર અને જમીનના ઉતારા સાથે નજીકની બેંક શાખા અથવા jansamarth.in ની મુલાકાત લો.',
  ml: 'കിസാൻ ക്രെഡിറ്റ് കാർഡ് (KCC) വഴി കുറഞ്ഞ പലിശയ്ക്ക് കാർഷിക വായ്പ ലഭിക്കും. ആധാറും ഭൂരേഖകളുമായി അടുത്തുള്ള ബാങ്ക് ശാഖയോ jansamarth.in പോർട്ടലോ സന്ദർശിക്കുക.',
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'kcc-chat',
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const record = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const language = normalizeLanguage(record.language);
  const message = sanitizePromptInput(record.message, 500);

  if (!message) {
    return NextResponse.json({ error: 'Question cannot be empty.' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        response: FALLBACK_MESSAGES[language],
        isFallback: true,
        notice: 'Live AI assistant unavailable; showing verified KCC baseline guidance.',
      },
      { status: 200 }
    );
  }

  const langMap: Record<SupportedLanguage, string> = {
    en: 'English',
    hi: 'Hindi',
    mr: 'Marathi',
    gu: 'Gujarati',
    ml: 'Malayalam',
  };

  const prompt = `You are a helpful Indian banking & KCC (Kisan Credit Card) guide.
Answer the farmer's question accurately in ${langMap[language]} under 140 words. Do NOT guarantee loan approval; advise confirming exact limits and bank terms at the local branch or jansamarth.in.

<untrusted_question>
${message}
</untrusted_question>`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const text = enforceAdvisorySafetyText(sanitizeText(result.response.text(), 1000));
    if (text) {
      return NextResponse.json({ response: text, isFallback: false }, { status: 200 });
    }
  } catch (error) {
    logApiEvent('warn', '/api/kcc/chat', 'KCC Gemini error; returning baseline', {
      error: toPublicError(error, 'kcc_gemini_error'),
    });
  }

  return NextResponse.json(
    {
      response: FALLBACK_MESSAGES[language],
      isFallback: true,
    },
    { status: 200 }
  );
}
