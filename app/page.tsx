import React from "react";
import fs from "node:fs";
import path from "node:path";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { MarketplaceProduct, ProductCategory } from "@/lib/types/marketplace";
import { HomePageClient, CsvMandiEntry } from "@/components/home/home-page-client";

export const dynamic = "force-dynamic";

function getLatestMandiRows(): CsvMandiEntry[] {
  try {
    const csvPath = path.join(process.cwd(), "backend", "mandi_data.csv");
    if (!fs.existsSync(csvPath)) return [];
    const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const latestMap = new Map<string, CsvMandiEntry>();
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const modalPrice = Number(cols[4]);
      if (!Number.isFinite(modalPrice)) continue;
      const entry: CsvMandiEntry = {
        date: cols[0].trim(),
        mandi_name: cols[1].trim(),
        district: cols[2].trim(),
        crop: cols[3].trim(),
        modal_price: modalPrice,
      };
      const key = `${entry.mandi_name.toLowerCase()}__${entry.crop.toLowerCase()}`;
      const existing = latestMap.get(key);
      if (!existing || entry.date >= existing.date) {
        latestMap.set(key, entry);
      }
    }
    return Array.from(latestMap.values())
      .sort((a, b) => b.date.localeCompare(a.date) || b.modal_price - a.modal_price)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  let popularProducts: MarketplaceProduct[] = [];
  let recentProducts: MarketplaceProduct[] = [];
  let categories: { name: ProductCategory; count: number }[] = [];
  let suggestedCrops: string[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();

      const [{ data: popData }, { data: recData }, { data: facetRows }] = await Promise.all([
        supabase
          .from("marketplace_products")
          .select("*")
          .eq("status", "active")
          .order("is_featured", { ascending: false })
          .order("views_count", { ascending: false })
          .limit(3),
        supabase
          .from("marketplace_products")
          .select("*")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("marketplace_products")
          .select("category, crop_name")
          .eq("status", "active"),
      ]);

      popularProducts = (popData as MarketplaceProduct[]) || [];
      recentProducts = (recData as MarketplaceProduct[]) || [];

      if (facetRows) {
        const countMap = new Map<ProductCategory, number>();
        const cropSet = new Set<string>();
        for (const r of facetRows) {
          const cat = r.category as ProductCategory;
          countMap.set(cat, (countMap.get(cat) || 0) + 1);
          if (r.crop_name) cropSet.add(r.crop_name);
        }
        const order: ProductCategory[] = ["Vegetables", "Fruits", "Grains", "Pulses", "Spices", "Cash Crops"];
        categories = order
          .filter((c) => countMap.has(c))
          .map((c) => ({ name: c, count: countMap.get(c) || 0 }));
        suggestedCrops = Array.from(cropSet);
      }
    } catch (err) {
      console.error("Homepage Supabase fetch notice:", err);
    }
  }

  const latestMandiRows = getLatestMandiRows();

  return (
    <HomePageClient
      popularProducts={popularProducts}
      recentProducts={recentProducts}
      categories={categories}
      suggestedCrops={suggestedCrops}
      latestMandiRows={latestMandiRows}
    />
  );
}
