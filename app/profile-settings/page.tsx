"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageHeader } from "@/components/common/page-header";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { marketplaceService } from "@/lib/services/marketplace-service";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  User,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Save,
  Tractor,
  Settings,
  Wheat,
  ArrowRight,
  AlertCircle,
  Palette,
} from "lucide-react";

export default function ProfileSettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const { t, changeLanguage } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [myListings, setMyListings] = useState<MarketplaceProduct[]>([]);

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [state, setState] = useState(user?.state || "Maharashtra");
  const [district, setDistrict] = useState(user?.district || "Nashik");
  const [village, setVillage] = useState(user?.village || "");
  const [crops, setCrops] = useState(user?.crops || "Red Onion, Tomato");
  const [farmSize, setFarmSize] = useState(user?.farm_size || "5 Acres");
  const [language, setLanguage] = useState(user?.preferred_language || "HI");

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setEmail(user.email || "");
      setMobile(user.mobile || "");
      setState(user.state || "Maharashtra");
      setDistrict(user.district || "Nashik");
      setVillage(user.village || "");
      setCrops(user.crops || "Red Onion, Tomato");
      setFarmSize(user.farm_size || "5 Acres");
      setLanguage(user.preferred_language || "HI");
      marketplaceService.getMyListings().then(setMyListings).catch(() => null);
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError("");
    setSavedSuccess(false);
    try {
      await updateProfile({
        full_name: fullName,
        mobile,
        state,
        district,
        village,
        crops,
        farm_size: farmSize,
        preferred_language: language,
      });
      const mapped = language.toLowerCase();
      if (mapped === "en" || mapped === "hi" || mapped === "mr") {
        changeLanguage(mapped);
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to update profile. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const initial = fullName[0] ? fullName[0].toUpperCase() : "F";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar className="hidden lg:flex" />
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header onMobileMenuOpen={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <PageHeader
            title={t("profileSettings.title")}
            subtitle={t("profileSettings.subtitle")}
            badgeText={t("profileSettings.badge")}
            icon={<Settings className="w-4 h-4 text-[#FACC15]" />}
          />

          {/* Website Language & Display Theme Card */}
          <Card className="border-border bg-card shadow-2xs rounded-2xl">
            <CardHeader className="pb-3 border-b border-border/70">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-[#14452F] dark:text-emerald-300">
                <Palette className="w-4 h-4 text-primary" /> {t("profileSettings.appearanceTitle")}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("profileSettings.appearanceSubtitle")}
              </p>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
              <LanguageSwitcher variant="panel" />
              <ThemeSwitcher variant="panel" />
            </CardContent>
          </Card>

          {savedSuccess && (
            <div className="flex items-center gap-2.5 p-3.5 bg-card border-2 border-primary rounded-xl text-[#14452F] dark:text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
              <span>{t("profileSettings.savedSuccess")}</span>
            </div>
          )}

          {saveError && (
            <div className="flex items-center gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-[#B91C1C] dark:text-red-300 text-sm font-semibold">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Summary Card */}
            <div className="lg:col-span-4 space-y-6">
              <Card className="border-border bg-card shadow-2xs rounded-2xl">
                <CardContent className="pt-6 text-center space-y-4">
                  <Avatar className="h-20 w-20 mx-auto border-2 border-[#14452F]">
                    <AvatarFallback className="bg-[#14452F] text-[#FACC15] font-bold text-2xl">
                      {initial}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">{fullName || "Farmer"}</h2>
                    <p className="text-xs text-muted-foreground font-medium">{email}</p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-foreground text-xs font-semibold border border-border">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                      {t("nav.verifiedFarmer")}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border text-left space-y-2.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-500" /> {t("profileSettings.district")}
                      </span>
                      <span className="font-semibold text-foreground">{district}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Tractor className="w-3.5 h-3.5 text-primary" /> {t("profileSettings.farmSize")}
                      </span>
                      <span className="font-semibold text-foreground">{farmSize}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Wheat className="w-3.5 h-3.5 text-primary" /> {t("profileSettings.crops")}
                      </span>
                      <span className="font-semibold text-foreground truncate max-w-[140px]">
                        {crops}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {myListings.length > 0 && (
                <Card className="border-border bg-card shadow-2xs rounded-2xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-[#14452F] dark:text-emerald-300">
                      {t("profileSettings.listingsTitle")} ({myListings.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {myListings.map((item) => (
                      <Link
                        key={item.id}
                        href={`/marketplace/${item.id}`}
                        className="flex items-center justify-between p-3 rounded-xl bg-background border border-border hover:bg-muted transition-colors text-xs"
                      >
                        <div>
                          <p className="font-bold text-foreground">{item.name}</p>
                          <p className="text-muted-foreground tabular-nums">
                            {item.quantity_available} {item.unit} • ₹{item.price_per_unit}/{item.unit}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-primary" />
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Editable Profile Fields */}
            <div className="lg:col-span-8 space-y-6">
              <Card className="border-border bg-card shadow-2xs rounded-2xl">
                <CardHeader className="pb-3 border-b border-border/70">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-[#14452F] dark:text-emerald-300">
                    <User className="w-4 h-4 text-primary" /> {t("profileSettings.profileTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.fullName")}
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.email")}
                      </label>
                      <input
                        type="email"
                        disabled
                        value={email}
                        className="w-full h-11 bg-muted border border-border rounded-xl px-3 text-sm text-muted-foreground cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.mobile")}
                      </label>
                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.preferredLanguage")}
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      >
                        <option value="HI">हिंदी (Hindi)</option>
                        <option value="EN">English</option>
                        <option value="MR">मराठी (Marathi)</option>
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-2xs rounded-2xl">
                <CardHeader className="pb-3 border-b border-border/70">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-[#14452F] dark:text-emerald-300">
                    <MapPin className="w-4 h-4 text-amber-500" /> {t("profileSettings.district")} &amp; {t("profileSettings.crops")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.district")}
                      </label>
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.state")}
                      </label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.village")}
                      </label>
                      <input
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="Pimpalgaon"
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.crops")}
                      </label>
                      <input
                        type="text"
                        value={crops}
                        onChange={(e) => setCrops(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        {t("profileSettings.farmSize")}
                      </label>
                      <input
                        type="text"
                        value={farmSize}
                        onChange={(e) => setFarmSize(e.target.value)}
                        className="w-full h-11 bg-background border border-border rounded-xl px-3 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  onClick={logout}
                  variant="outline"
                  className="km-btn-press border-destructive/40 text-destructive hover:bg-destructive/10 text-sm h-11 px-5 rounded-xl font-semibold"
                >
                  {t("nav.logout")}
                </Button>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="km-btn-press bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold h-11 px-6 rounded-xl flex items-center gap-2 text-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? t("profileSettings.saving") : t("profileSettings.saveBtn")}</span>
                </Button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
