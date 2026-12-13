"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Pencil,
  PauseCircle,
  PlayCircle,
  CheckCheck,
  ExternalLink,
  PlusCircle,
  Loader2,
  PackageOpen,
  Calendar,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { marketplaceService } from "@/lib/services/marketplace-service";
import { MarketplaceProduct } from "@/lib/types/marketplace";

type StatusTab = "all" | "active" | "paused" | "sold";

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusBadge(status: MarketplaceProduct["status"]) {
  switch (status) {
    case "active":
      return "bg-emerald-50 text-[#14452F] border-emerald-200";
    case "paused":
      return "bg-amber-50 text-[#92400E] border-amber-200";
    case "sold":
      return "bg-slate-100 text-slate-700 border-slate-300";
    default:
      return "bg-[#EFECE2] text-[#4A564D] border-[#DFD9C8]";
  }
}

export function MyListingsManager() {
  const [listings, setListings] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    product: MarketplaceProduct;
    nextStatus: "sold" | "paused" | "active";
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    marketplaceService
      .getMyListings("all")
      .then((rows) => {
        if (active) {
          setListings(rows);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load your produce listings.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = {
    all: listings.length,
    active: listings.filter((l) => l.status === "active").length,
    paused: listings.filter((l) => l.status === "paused").length,
    sold: listings.filter((l) => l.status === "sold").length,
  };

  const visibleListings =
    activeTab === "all" ? listings : listings.filter((l) => l.status === activeTab);

  const handleStatusChange = async (
    product: MarketplaceProduct,
    nextStatus: "active" | "paused" | "sold"
  ) => {
    setBusyId(product.id);
    setError("");
    setNotice("");
    try {
      const res = await marketplaceService.updateListing(product.id, { status: nextStatus });
      setListings((prev) =>
        prev.map((item) => (item.id === product.id ? res.product : item))
      );
      setConfirmAction(null);
      const label =
        nextStatus === "sold"
          ? "marked as Sold"
          : nextStatus === "paused"
            ? "paused"
            : "reactivated";
      setNotice(`"${res.product.name}" has been ${label}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update listing status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banners */}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-[#14452F] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-[#B91C1C] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Confirmation Dialog Bar */}
      {confirmAction && (
        <div className="p-5 rounded-2xl bg-[#FFFBEB] border border-[#FCD34D] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <h3 className="font-heading font-bold text-sm text-[#92400E]">
              {confirmAction.nextStatus === "sold"
                ? `Mark "${confirmAction.product.name}" as Sold?`
                : `Pause "${confirmAction.product.name}"?`}
            </h3>
            <p className="text-xs text-[#78350F]">
              {confirmAction.nextStatus === "sold"
                ? "Marking this lot as Sold removes it from public search results while keeping it in your Sold history."
                : "Paused listings are temporarily hidden from buyers until you reactivate them."}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyId === confirmAction.product.id}
              onClick={() => setConfirmAction(null)}
              className="h-9 px-4 rounded-xl border-[#D98A00]/40 bg-white text-[#1C241E]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busyId === confirmAction.product.id}
              onClick={() =>
                handleStatusChange(confirmAction.product, confirmAction.nextStatus)
              }
              className="h-9 px-4 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white"
            >
              {busyId === confirmAction.product.id ? "Updating..." : "Confirm"}
            </Button>
          </div>
        </div>
      )}

      {/* Status Filter Tabs + New Listing Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#DFD9C8] rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All Lots" },
              { key: "active", label: "Active" },
              { key: "paused", label: "Paused" },
              { key: "sold", label: "Sold" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#14452F] text-white"
                    : "bg-[#FAF8F3] text-[#4A564D] hover:bg-[#EFECE2] hover:text-[#1C241E]"
                }`}
              >
                {tab.label} ({counts[tab.key]})
              </button>
            );
          })}
        </div>

        <Link
          href="/sell-produce"
          className="km-btn-press inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#2E7D32] hover:bg-[#14452F] text-white text-xs font-bold"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Produce Listing</span>
        </Link>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="p-12 bg-white border border-[#DFD9C8] rounded-3xl flex flex-col items-center justify-center gap-3 text-sm text-[#4A564D]">
          <Loader2 className="w-7 h-7 animate-spin text-[#14452F]" />
          <span>Loading your produce listings...</span>
        </div>
      ) : visibleListings.length === 0 ? (
        <div className="p-12 bg-white border border-[#DFD9C8] rounded-3xl text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFECE2] text-[#14452F] flex items-center justify-center mx-auto">
            <PackageOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-heading text-lg font-bold text-[#1C241E]">
              {activeTab === "all"
                ? "No Produce Listings Yet"
                : `No ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Listings`}
            </h2>
            <p className="text-sm text-[#4A564D]">
              {activeTab === "all"
                ? "Publish your harvested lot to connect directly with verified regional buyers."
                : "Try switching tabs or publish a new crop lot to the marketplace."}
            </p>
          </div>
          <Link
            href="/sell-produce"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#14452F] text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Sell Crop Produce</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleListings.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white border border-[#DFD9C8] rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs"
              >
                <div className="p-5 flex gap-4">
                  <img
                    src={item.image_url || "/images/crops/red-onion.jpg"}
                    alt={item.name}
                    className="w-24 h-24 rounded-xl object-cover border border-[#DFD9C8] bg-[#EFECE2] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading font-bold text-base text-[#1C241E] line-clamp-1">
                        {item.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide shrink-0 ${getStatusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A564D]">
                      {item.category} • {item.crop_name}
                      {item.variety ? ` (${item.variety})` : ""} • {item.quality_grade}
                    </p>

                    <div className="flex flex-wrap items-baseline gap-4 pt-1 tabular-nums">
                      <span className="text-lg font-extrabold text-[#14452F]">
                        ₹{Number(item.price_per_unit).toLocaleString("en-IN")}
                        <span className="text-xs font-semibold text-[#4A564D]">
                          /{item.unit}
                        </span>
                      </span>
                      <span className="text-xs font-bold text-[#1C241E]">
                        Qty: {Number(item.quantity_available).toLocaleString("en-IN")} {item.unit}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4A564D] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#D98A00]" />
                        {[item.city_village, item.district, item.state].filter(Boolean).join(", ")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Created {formatShortDate(item.created_at)}
                      </span>
                      <span>Updated {formatShortDate(item.updated_at)}</span>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="px-5 py-3 bg-[#FAF8F3] border-t border-[#EFECE2] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setEditingProduct(item)}
                      className="h-9 px-3 rounded-xl border-[#14452F]/30 bg-white text-[#14452F] font-semibold text-xs gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>

                    {item.status === "active" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setConfirmAction({ product: item, nextStatus: "paused" })}
                        className="h-9 px-3 rounded-xl border-[#DFD9C8] bg-white text-[#92400E] font-semibold text-xs gap-1.5"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </Button>
                    )}

                    {(item.status === "paused" || item.status === "sold") && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(item, "active")}
                        className="h-9 px-3 rounded-xl border-emerald-300 bg-white text-[#14452F] font-semibold text-xs gap-1.5"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Reactivate</span>
                      </Button>
                    )}

                    {item.status !== "sold" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setConfirmAction({ product: item, nextStatus: "sold" })}
                        className="h-9 px-3 rounded-xl border-[#DFD9C8] bg-white text-[#1C241E] font-semibold text-xs gap-1.5"
                      >
                        <CheckCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                        <span>Mark as Sold</span>
                      </Button>
                    )}
                  </div>

                  <Link
                    href={`/marketplace/${item.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] hover:text-[#2E7D32]"
                  >
                    <span>View Details</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editingProduct && (
        <EditListingModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated, msg) => {
            setListings((prev) =>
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
