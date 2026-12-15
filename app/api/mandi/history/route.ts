import { NextRequest, NextResponse } from "next/server";
import { cropsMatch, fetchVerifiedMandiDataset } from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "Tomato";
  const district = sp.get("district") || "";

  const dataset = await fetchVerifiedMandiDataset({ crop, district: district || undefined });
  const points = dataset.rows
    .filter(
      (r) =>
        cropsMatch(r.crop, crop) &&
        (!district || r.district.toLowerCase() === district.trim().toLowerCase())
    )
    .sort((a, b) => a.price_date.localeCompare(b.price_date));

  return NextResponse.json({
    success: points.length > 0,
    priceUnit: "Rs/Quintal",
    data: points.map((p) => ({
      date: p.price_date,
      mandiName: p.mandi_name,
      district: p.district,
      crop: p.crop,
      modalPricePerQuintal: p.modal_price,
      modalPricePerKg: p.modal_price_per_kg,
      source: p.source,
    })),
  });
}
