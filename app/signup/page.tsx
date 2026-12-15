"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { SiteHeader } from "@/components/layout/site-header";
import {
  Sprout,
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  Wheat,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SignupPage() {
  const { signup } = useAuth();
  const { t, language } = useLanguage();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [district, setDistrict] = useState("Nashik");
  const [village, setVillage] = useState("");
  const [crops, setCrops] = useState("Red Onion, Tomato");
  const [farmSize, setFarmSize] = useState("5 Acres");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError("");
    setSuccess("");

    const trimmedName = fullName.trim();
    const trimmedEmail = email.toLowerCase().trim();
    const trimmedDistrict = district.trim();

    if (!trimmedName || !trimmedEmail || !password || !trimmedDistrict) {
      setError(t("auth.errRequiredFields"));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError(t("auth.errValidEmail"));
      return;
    }

    if (password.length < 6) {
      setError(t("auth.errPasswordLength"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.errPasswordMatch"));
      return;
    }

    if (mobile.trim() && !/^[\d\s\-\+\(\)]{10,}$/.test(mobile.trim())) {
      setError(t("auth.errValidMobile"));
      return;
    }

    setIsSubmitting(true);
    try {
      await signup({
        full_name: trimmedName,
        email: trimmedEmail,
        password,
        mobile: mobile.trim(),
        state: stateName,
        district: trimmedDistrict,
        village: village.trim(),
        preferred_language: language === "mr" ? "MR" : language === "en" ? "EN" : "HI",
        crops: crops.trim(),
        farm_size: farmSize.trim(),
      });
      setSuccess(t("common.loading"));
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : t("auth.errRequiredFields");
      setError(msg);
      setIsSubmitting(false);
    }
  };

  const passwordStrength =
    password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <div className="flex-1 flex items-center justify-center p-4 md:p-6 my-4">
        <div className="w-full max-w-lg bg-card border border-border rounded-3xl shadow-sm p-6 md:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#14452F] flex items-center justify-center text-[#FACC15]">
              <Sprout className="w-7 h-7 stroke-[2.2]" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#14452F] dark:text-emerald-300 font-heading">
              {t("auth.signupTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("auth.signupSubtitle")}</p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-[#B91C1C] dark:text-red-300 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 p-3.5 bg-muted border border-primary/40 rounded-xl text-foreground text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-primary mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.fullNameLabel")} *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Ramesh Patil"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.emailLabel")} *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.passwordLabel")} *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-10 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-1.5 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      passwordStrength === 0
                        ? "w-0"
                        : passwordStrength === 1
                        ? "w-1/3 bg-[#B91C1C]"
                        : passwordStrength === 2
                        ? "w-2/3 bg-[#D98A00]"
                        : "w-full bg-[#2E7D32]"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.confirmPasswordLabel")} *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="text-xs text-destructive mt-1">{t("auth.errPasswordMatch")}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.mobileLabel")}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.stateLabel")}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Madhya Pradesh">Madhya Pradesh</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Gujarat">Gujarat</option>
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.districtLabel")} *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nashik, Pune"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.villageLabel")}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Pimpalgaon"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.cropsLabel")}
                </label>
                <div className="relative">
                  <Wheat className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Red Onion, Tomato"
                    value={crops}
                    onChange={(e) => setCrops(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t("auth.farmSizeLabel")}
                </label>
                <div className="relative">
                  <Wheat className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. 5 Acres"
                    value={farmSize}
                    onChange={(e) => setFarmSize(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-11 bg-background border border-border rounded-xl pl-9 pr-3 text-sm text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="km-btn-press w-full h-12 bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("auth.creating")}</span>
                </>
              ) : (
                <>
                  <span>{t("auth.createBtn")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 text-center border-t border-border">
            <p className="text-sm text-muted-foreground">
              {t("auth.haveAccount")}{" "}
              <Link href="/login" className="text-[#14452F] dark:text-emerald-300 font-bold hover:underline">
                {t("auth.signInLink")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
