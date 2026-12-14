import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServerEnv } from "@/lib/supabase-server";
import { proxyBackendJson } from "@/lib/mandi/mandiRepository";

export async function GET() {
  const proxied = await proxyBackendJson<Record<string, unknown>>("/api/ml/model-status");
  if (proxied.ok) {
    return NextResponse.json(proxied.data, { status: proxied.status });
  }

  const env = getSupabaseServerEnv();
  if (env) {
    try {
      const client = createClient(env.url, env.anonKey, { auth: { persistSession: false } });
      const { data } = await client
        .from("ml_model_registry")
        .select("*")
        .eq("is_active", true)
        .order("trained_at", { ascending: false })
        .limit(20);

      if (data && data.length > 0) {
        return NextResponse.json({
          success: true,
          model_loaded: true,
          model_version: data[0].model_version,
          model_trained_at: data[0].trained_at,
          train_data_start: data[0].train_start_date,
          train_data_end: data[0].train_end_date,
          price_unit: "Rs/Quintal",
          status: "registry_metadata_only",
          models: data,
        });
      }
    } catch {
      // Fall through cleanly
    }
  }

  return NextResponse.json({
    success: true,
    model_loaded: false,
    model_version: null,
    model_trained_at: null,
    train_data_start: null,
    train_data_end: null,
    price_unit: "Rs/Quintal",
    status: "insufficient_historical_data",
    message:
      "No validated multi-horizon ML model has been promoted yet because verified historical series require >= 18 chronological observations per crop-market pair.",
  });
}
