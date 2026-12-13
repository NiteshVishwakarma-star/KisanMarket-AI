import { NextResponse } from 'next/server';
import { isMongoConfigured } from '@/lib/mongodb';
import { isSupabaseServerConfigured } from '@/lib/supabase-server';
import { getRateLimitUsageSnapshot } from '@/lib/security/rateLimit';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        supabaseConfigured: isSupabaseServerConfigured(),
        fastApiUrlConfigured: Boolean(process.env.NEXT_PUBLIC_API_URL?.trim()),
        mongodbConfigured: isMongoConfigured(),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
        openweatherConfigured: Boolean(process.env.OPENWEATHER_API_KEY?.trim()),
        dataGovConfigured: Boolean(process.env.DATA_GOV_API_KEY?.trim()),
        elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      },
      usage: getRateLimitUsageSnapshot(),
    },
    { status: 200 }
  );
}
