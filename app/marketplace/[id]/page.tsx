"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  Scale,
  ShieldCheck,
  Sprout,
  Store,
  UserCheck,
  AlertCircle,
  Pencil,
  PauseCircle,
  PlayCircle,
  CheckCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProductCard } from "@/components/marketplace/product-card";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { Button } from "@/components/ui/button";
import { marketplaceService } from "@/lib/services/marketplace-service";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import { useAuth } from "@/lib/auth-context";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [related, setRelated] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingOpen, setEditingOpen] = useState(false);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [ownerNotice, setOwnerNotice] = useState("");
  const [ownerError, setOwnerError] = useState("");

  // Inquiry form state
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [requestedQty, setRequestedQty] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState("");
  const [inquiryError, setInquiryError] = useState("");

  useEffect(() => {
    if (user) {
      setBuyerName((prev) => prev || user.full_name || "");
      setBuyerContact((prev) => prev || user.mobile || user.email || "");
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await marketplaceService.getProductById(id);
        if (active) {
          setProduct(res.product);
          setRelated(res.related);
          if (
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("edit") === "1"
          ) {
            setEditingOpen(true);
          }
        }
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : "Product not found.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const isOwner = Boolean(
    user?.user_id && product?.seller_id && user.user_id === product.seller_id
  );

  const handleOwnerStatusUpdate = async (nextStatus: "active" | "paused" | "sold") => {
    if (!product || !isOwner || ownerBusy) return;
    setOwnerBusy(true);
    setOwnerError("");
    setOwnerNotice("");
    try {
      const res = await marketplaceService.updateListing(product.id, { status: nextStatus });
      setProduct(res.product);
      setOwnerNotice(
        nextStatus === "sold"
          ? "Listing marked as Sold."
          : nextStatus === "paused"
            ? "Listing paused."
            : "Listing reactivated."
      );
    } catch (err: unknown) {
      setOwnerError(err instanceof Error ? err.message : "Unable to update listing status.");
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || submitting) return;

    setInquiryError("");
    setInquirySuccess("");

    if (!buyerName.trim() || !buyerContact.trim() || !message.trim()) {
      setInquiryError("Please fill in your name, contact phone or email, and message.");
      return;
    }

    const qtyNum = requestedQty.trim() ? Number(requestedQty) : undefined;
    if (qtyNum !== undefined && (!Number.isFinite(qtyNum) || qtyNum <= 0)) {
      setInquiryError("Requested quantity must be greater than zero.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await marketplaceService.submitInquiry({
        product_id: product.id,
        buyer_name: buyerName.trim(),
        buyer_contact: buyerContact.trim(),
        requested_quantity: qtyNum,
        unit: product.unit,
        message: message.trim(),
      });
      setInquirySuccess(res.message);
      setMessage("");
      setRequestedQty("");
    } catch (err: unknown) {
      setInquiryError(err instanceof Error ? err.message : "Failed to send inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EE] text-[#1C241E]">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Back navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#14452F] hover:text-[#2E7D32]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </button>

          {product && (
            <div className="text-xs font-medium text-[#4A564D] flex items-center gap-2">
              <Link href="/marketplace" className="hover:underline">
                Marketplace
              </Link>
              <span>/</span>
              <Link
                href={`/marketplace?category=${encodeURIComponent(product.category)}`}
                className="hover:underline"
              >
                {product.category}
              </Link>
              <span>/</span>
              <span className="text-[#1C241E] font-semibold">{product.name}</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
            <div className="lg:col-span-6 aspect-[4/3] rounded-3xl bg-[#EFECE2]" />
            <div className="lg:col-span-6 space-y-4">
              <div className="h-8 w-2/3 bg-[#EFECE2] rounded-xl" />
              <div className="h-5 w-1/3 bg-[#EFECE2] rounded-lg" />
              <div className="h-32 bg-[#EFECE2] rounded-2xl" />
              <div className="h-48 bg-[#EFECE2] rounded-2xl" />
            </div>
          </div>
        ) : error || !product ? (
          <div className="bg-white border border-[#DFD9C8] rounded-3xl p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#B91C1C] mx-auto" />
            <h1 className="font-heading text-2xl font-bold text-[#1C241E]">
              Produce Listing Not Available
            </h1>
            <p className="text-sm text-[#4A564D]">
              {error || "This product may have been sold or removed."}
            </p>
            <Link
              href="/marketplace"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl bg-[#14452F] text-white font-semibold text-sm"
            >
              Browse Active Marketplace
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Larger Product Image + Seller Trust Card */}
              <div className="lg:col-span-6 space-y-6">
                <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-[#DFD9C8] bg-[#EFECE2] shadow-sm">
                  <img
                    src={product.image_url || "/images/crops/red-onion.jpg"}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                    <span className="px-3 py-1 rounded-xl bg-[#14452F]/90 text-white text-xs font-semibold">
                      {product.category}
                    </span>
                    {product.is_organic && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#FEF3C7] text-[#854D0E] border border-[#FDE68A] text-xs font-bold">
                        <Sprout className="w-3.5 h-3.5" />
                        Organic Produce
                      </span>
                    )}
                  </div>
                </div>

                {/* Safe Seller Summary (No private PII exposed) */}
                <div className="bg-white border border-[#DFD9C8] rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#14452F] text-[#FACC15] flex items-center justify-center">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-heading font-bold text-lg text-[#1C241E]">
                          {product.seller_name}
                        </h2>
                        <p className="text-sm text-[#4A564D]">
                          {[product.city_village, product.district, product.state]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFECE2] text-[#14452F] text-xs font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                      Verified Seller
                    </span>
                  </div>

                  <p className="text-xs text-[#4A564D] leading-relaxed bg-[#FAF8F3] p-3 rounded-xl border border-[#EFECE2]">
                    Seller contact numbers and email addresses are kept private for farmer safety. Submit an inquiry on this page to request lot inspection or dispatch coordination.
                  </p>
                </div>
              </div>

              {/* Right Column: Complete Specs + Inquiry Action */}
              <div className="lg:col-span-6 space-y-6">
                {isOwner && (
                  <div className="bg-white border-2 border-[#14452F]/25 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wide text-[#14452F]">
                          Owner Listing Controls
                        </span>
                        <p className="text-xs text-[#4A564D]">
                          Status:{" "}
                          <strong className="uppercase text-[#1C241E]">{product.status}</strong> •
                          Last updated{" "}
                          {new Date(product.updated_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <Link
                        href="/my-listings"
                        className="text-xs font-bold text-[#14452F] hover:underline"
                      >
                        Manage All My Listings →
                      </Link>
                    </div>

                    {ownerNotice && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#14452F]">
                        {ownerNotice}
                      </div>
                    )}
                    {ownerError && (
                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#B91C1C]">
                        {ownerError}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={ownerBusy}
                        onClick={() => setEditingOpen(true)}
                        className="h-9 px-3.5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white text-xs font-semibold gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Listing</span>
                      </Button>

                      {product.status === "active" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={ownerBusy}
                          onClick={() => handleOwnerStatusUpdate("paused")}
                          className="h-9 px-3.5 rounded-xl border-[#DFD9C8] text-[#92400E] text-xs font-semibold gap-1.5"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </Button>
                      )}

                      {(product.status === "paused" || product.status === "sold") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={ownerBusy}
                          onClick={() => handleOwnerStatusUpdate("active")}
                          className="h-9 px-3.5 rounded-xl border-emerald-300 text-[#14452F] text-xs font-semibold gap-1.5"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Reactivate</span>
                        </Button>
                      )}

                      {product.status !== "sold" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={ownerBusy}
                          onClick={() => handleOwnerStatusUpdate("sold")}
                          className="h-9 px-3.5 rounded-xl border-[#DFD9C8] text-[#1C241E] text-xs font-semibold gap-1.5"
                        >
                          <CheckCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <span>Mark as Sold</span>
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                <div className="bg-white border border-[#DFD9C8] rounded-3xl p-6 sm:p-7 space-y-6">
                  <div className="space-y-2">
                    <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                      {product.name}
                    </h1>
                    <p className="text-base text-[#4A564D]">
                      Crop: <strong className="text-[#1C241E]">{product.crop_name}</strong>
                      {product.variety ? ` • Variety: ${product.variety}` : ""}
                    </p>
                  </div>

                  {/* Price & Available Volume */}
                  <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-[#F7F5EE] border border-[#DFD9C8]">
                    <div className="tabular-nums">
                      <span className="text-xs font-semibold text-[#4A564D] block">Asking Price</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-3xl font-extrabold text-[#14452F]">
                          ₹{Number(product.price_per_unit).toLocaleString("en-IN")}
                        </span>
                        <span className="text-sm font-semibold text-[#4A564D]">
                          / {product.unit}
                        </span>
                      </div>
                    </div>

                    <div className="tabular-nums">
                      <span className="text-xs font-semibold text-[#4A564D] block">
                        Available Quantity
                      </span>
                      <div className="flex items-center gap-1.5 mt-1 text-xl font-bold text-[#1C241E]">
                        <Scale className="w-5 h-5 text-[#2E7D32]" />
                        <span>
                          {Number(product.quantity_available).toLocaleString("en-IN")} {product.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {product.description && (
                    <div className="space-y-1.5">
                      <h2 className="font-heading font-bold text-sm text-[#14452F]">
                        Lot Description
                      </h2>
                      <p className="text-sm text-[#4A564D] leading-relaxed">{product.description}</p>
                    </div>
                  )}

                  {/* Specification Grid */}
                  <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-[#EFECE2] text-sm">
                    <div>
                      <dt className="text-xs font-medium text-[#4A564D]">Quality Grade</dt>
                      <dd className="font-bold text-[#1C241E] mt-0.5">{product.quality_grade}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4A564D]">Condition / Freshness</dt>
                      <dd className="font-bold text-[#1C241E] mt-0.5">{product.freshness}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4A564D] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D98A00]" />
                        District &amp; State
                      </dt>
                      <dd className="font-bold text-[#1C241E] mt-0.5">
                        {product.district}, {product.state}
                      </dd>
                    </div>
                    {product.mandi_reference && (
                      <div>
                        <dt className="text-xs font-medium text-[#4A564D] flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-[#2E7D32]" />
                          Reference Mandi
                        </dt>
                        <dd className="font-bold text-[#1C241E] mt-0.5">{product.mandi_reference}</dd>
                      </div>
                    )}
                    {product.harvest_date && (
                      <div>
                        <dt className="text-xs font-medium text-[#4A564D] flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#4A564D]" />
                          Harvest Date
                        </dt>
                        <dd className="font-bold text-[#1C241E] mt-0.5 tabular-nums">
                          {new Date(product.harvest_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Inquiry Form Card */}
                <div className="bg-white border border-[#DFD9C8] rounded-3xl p-6 sm:p-7 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#EFECE2] text-[#14452F] flex items-center justify-center">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-heading font-bold text-lg text-[#1C241E]">
                        Contact Seller / Request Quote
                      </h2>
                      <p className="text-xs text-[#4A564D]">
                        Send your quantity requirement and pickup details securely.
                      </p>
                    </div>
                  </div>

                  {inquiryError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-[#B91C1C]">
                      {inquiryError}
                    </div>
                  )}

                  {inquirySuccess && (
                    <div className="p-3.5 rounded-xl bg-[#EFECE2] border border-[#2E7D32]/40 text-sm font-medium text-[#14452F] flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
                      <span>{inquirySuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#1C241E] mb-1">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          placeholder="e.g. Rajesh Traders"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F3] border border-[#DFD9C8] text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1C241E] mb-1">
                          Phone or Email *
                        </label>
                        <input
                          type="text"
                          required
                          value={buyerContact}
                          onChange={(e) => setBuyerContact(e.target.value)}
                          placeholder="Phone number or email"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F3] border border-[#DFD9C8] text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C241E] mb-1">
                        Needed Quantity ({product.unit})
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={requestedQty}
                        onChange={(e) => setRequestedQty(e.target.value)}
                        placeholder={`Up to ${product.quantity_available} ${product.unit}`}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F3] border border-[#DFD9C8] text-sm text-[#1C241E] tabular-nums focus:outline-none focus:bg-white focus:border-[#14452F]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C241E] mb-1">
                        Inquiry Message *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={`Interested in ${product.name}. Please share pickup slot or inspection availability.`}
                        className="w-full p-3.5 rounded-xl bg-[#FAF8F3] border border-[#DFD9C8] text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="km-btn-press w-full h-12 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-base gap-2"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending Inquiry...</span>
                        </>
                      ) : (
                        <span>Send Direct Inquiry</span>
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>

            {/* Related Produce */}
            {related.length > 0 && (
              <section className="pt-8 border-t border-[#DFD9C8] space-y-6">
                <h2 className="font-heading text-2xl font-extrabold text-[#14452F]">
                  More in {product.category}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {editingOpen && product && isOwner && (
        <EditListingModal
          key={product.id}
          product={product}
          onClose={() => setEditingOpen(false)}
          onSaved={(updated, message) => {
            setProduct(updated);
            setEditingOpen(false);
            setOwnerNotice(message);
          }}
        />
      )}

      <SiteFooter />
    </div>
  );
}
