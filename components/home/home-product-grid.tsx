"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ProductCard } from "@/components/marketplace/product-card";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { useAuth } from "@/lib/auth-context";
import { MarketplaceProduct } from "@/lib/types/marketplace";

interface HomeProductGridProps {
  initialProducts: MarketplaceProduct[];
  columnsClassName?: string;
}

export function HomeProductGrid({
  initialProducts,
  columnsClassName = "grid grid-cols-1 md:grid-cols-3 gap-6",
}: HomeProductGridProps) {
  const { user } = useAuth();
  const [products, setProducts] = useState<MarketplaceProduct[]>(initialProducts);
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);
  const [notice, setNotice] = useState("");

  return (
    <div className="space-y-4">
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-[#14452F] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice("")} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      <div className={columnsClassName}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            currentUserId={user?.user_id}
            onEditClick={(p) => setEditingProduct(p)}
          />
        ))}
      </div>

      {editingProduct && (
        <EditListingModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated, msg) => {
            setProducts((prev) =>
              prev.map((row) => (row.id === updated.id ? updated : row))
            );
            setEditingProduct(null);
            setNotice(msg);
          }}
        />
      )}
    </div>
  );
}
