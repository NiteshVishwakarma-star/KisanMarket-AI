"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sprout,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  PlusCircle,
  Package,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const { user, isLoading, logout } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  const NAV_LINKS = [
    { label: t("nav.home"), href: "/" },
    { label: t("nav.marketplace"), href: "/marketplace" },
    { label: t("nav.cropPrices"), href: "/market-prices" },
    { label: t("nav.cropDoctor"), href: "/crop-analysis" },
    { label: t("nav.weather"), href: "/weather" },
    { label: t("nav.schemes"), href: "/schemes" },
    { label: t("nav.aiAssistant"), href: "/ai-assistant" },
  ];

  const ADVISORY_TOOL_LINKS = [
    { label: t("nav.voiceAssistant"), href: "/voice-assistant" },
    { label: t("nav.kccApplication"), href: "/kcc-application" },
    { label: t("nav.eligibilityChecker"), href: "/schemes/eligibility-checker" },
    { label: t("nav.farmingCalendar"), href: "/calendar" },
    { label: t("nav.farmTasks"), href: "/tasks" },
    { label: t("nav.researchPoster"), href: "/research-poster" },
    { label: t("nav.aboutUs"), href: "/about" },
  ];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setToolsOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const displayName = user?.full_name || "Farmer";
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-18 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group focus:outline-none">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#14452F] flex items-center justify-center text-[#FACC15] shadow-xs transition-transform duration-200 group-hover:scale-105">
              <Sprout className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-base sm:text-xl tracking-tight text-[#14452F] dark:text-emerald-300">
                  KisanMarket
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#EAB308]/20 text-[#854D0E] dark:text-[#FDE68A] border border-[#EAB308]/40">
                  AI
                </span>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground hidden sm:block">
                {t("nav.brandTagline")}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden xl:flex items-center gap-0.5 flex-1 justify-center min-w-0" aria-label="Primary Navigation">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2 2xl:px-3 py-2 rounded-xl text-xs 2xl:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#14452F] text-white dark:bg-emerald-600 dark:text-white"
                      : "text-foreground hover:bg-muted hover:text-[#14452F] dark:hover:text-emerald-300"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="relative shrink-0" ref={toolsRef}>
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2 2xl:px-3 py-2 rounded-xl text-xs 2xl:text-sm font-semibold text-foreground hover:bg-muted hover:text-[#14452F] dark:hover:text-emerald-300 whitespace-nowrap transition-colors"
                aria-expanded={toolsOpen}
              >
                <span>{t("nav.moreTools")}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {toolsOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-popover text-popover-foreground border border-border rounded-2xl shadow-lg py-2 z-50">
                  {ADVISORY_TOOL_LINKS.map((tool) => (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      onClick={() => setToolsOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-popover-foreground hover:bg-muted hover:text-primary"
                    >
                      {tool.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Right Actions: Language + Theme + Auth + Mobile Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>

            {!isLoading && user ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/sell-produce">
                  <Button
                    variant="outline"
                    className="km-btn-press h-9 px-3 rounded-xl border-border bg-card text-foreground hover:bg-muted font-semibold text-xs gap-1.5"
                  >
                    <PlusCircle className="w-4 h-4 text-primary" />
                    <span className="hidden xl:inline">{t("nav.sellCrop")}</span>
                  </Button>
                </Link>

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((v) => !v)}
                    className="km-btn-press flex items-center gap-2 px-2 py-1 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors"
                    aria-expanded={dropdownOpen}
                  >
                    <Avatar className="h-7 w-7 border border-primary/30">
                      <AvatarFallback className="bg-[#14452F] text-white text-xs font-bold">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden xl:flex flex-col text-left">
                      <span className="text-xs font-bold text-foreground max-w-[96px] truncate">
                        {displayName}
                      </span>
                      <span className="text-[10px] text-primary font-medium">
                        {user.district || t("nav.verifiedFarmer")}
                      </span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-popover text-popover-foreground border border-border rounded-2xl shadow-lg py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-border/60">
                        <p className="text-sm font-bold text-foreground truncate">{displayName}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                      <Link
                        href="/dashboard"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-popover-foreground hover:bg-muted"
                      >
                        <LayoutDashboard className="w-4 h-4 text-primary" />
                        <span>{t("nav.farmerDashboard")}</span>
                      </Link>
                      <Link
                        href="/my-listings"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-popover-foreground hover:bg-muted"
                      >
                        <Package className="w-4 h-4 text-primary" />
                        <span>{t("nav.myListings")}</span>
                      </Link>
                      <Link
                        href="/profile-settings"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-popover-foreground hover:bg-muted"
                      >
                        <UserIcon className="w-4 h-4 text-primary" />
                        <span>{t("nav.profileSettings")}</span>
                      </Link>
                      <div className="my-1 border-t border-border/60" />
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10 text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t("nav.logout")}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link href="/login">
                  <Button
                    variant="ghost"
                    className="km-btn-press h-9 px-3 rounded-xl text-foreground hover:bg-muted font-semibold text-xs"
                  >
                    {t("nav.login")}
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button className="km-btn-press h-9 px-3.5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs">
                    {t("nav.signup")}
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              data-testid="mobile-menu-trigger"
              onClick={() => setMobileOpen(true)}
              className="xl:hidden p-2.5 rounded-xl bg-card border border-border text-foreground hover:bg-muted"
              aria-label={t("nav.openMenu")}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-background text-foreground h-full shadow-2xl border-r border-border flex flex-col z-10 km-drawer-enter">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#14452F] flex items-center justify-center text-[#FACC15]">
                  <Sprout className="w-5 h-5" />
                </div>
                <span className="font-heading font-extrabold text-base text-[#14452F] dark:text-emerald-300">
                  KisanMarket AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-muted-foreground hover:bg-muted"
                aria-label={t("nav.closeMenu")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Compact Mobile Preferences Panel */}
            <div className="p-4 border-b border-border bg-muted/40 space-y-3">
              <LanguageSwitcher variant="panel" />
              <ThemeSwitcher variant="panel" />
            </div>

            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {NAV_LINKS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-base font-semibold transition-colors ${
                      active
                        ? "bg-[#14452F] text-white dark:bg-emerald-600"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-2 border-t border-border/70 space-y-1">
                {ADVISORY_TOOL_LINKS.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    {tool.label}
                  </Link>
                ))}
              </div>

              {user && (
                <div className="pt-3 mt-3 border-t border-border space-y-1.5">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-foreground bg-card border border-border"
                  >
                    <LayoutDashboard className="w-5 h-5 text-primary" />
                    <span>{t("nav.farmerDashboard")}</span>
                  </Link>
                  <Link
                    href="/sell-produce"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-foreground bg-card border border-border"
                  >
                    <PlusCircle className="w-5 h-5 text-primary" />
                    <span>{t("nav.sellProduce")}</span>
                  </Link>
                  <Link
                    href="/my-listings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-foreground bg-card border border-border"
                  >
                    <Package className="w-5 h-5 text-primary" />
                    <span>{t("nav.myListings")}</span>
                  </Link>
                  <Link
                    href="/profile-settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-foreground hover:bg-muted"
                  >
                    <UserIcon className="w-5 h-5 text-primary" />
                    <span>{t("nav.profileSettings")}</span>
                  </Link>
                </div>
              )}
            </nav>

            <div className="p-4 border-t border-border bg-card">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-primary/40">
                      <AvatarFallback className="bg-[#14452F] text-white font-bold">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.district || "India"}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="w-full h-11 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 font-semibold gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t("nav.logout")}</span>
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="outline"
                      className="w-full h-11 rounded-xl border-border text-foreground font-semibold"
                    >
                      {t("nav.login")}
                    </Button>
                  </Link>
                  <Link href="/signup" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full h-11 rounded-xl bg-[#14452F] dark:bg-emerald-600 text-white font-semibold">
                      {t("nav.signup")}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
