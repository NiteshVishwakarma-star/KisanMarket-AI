"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Menu,
  ChevronDown,
  Search,
  LogOut,
  User as UserIcon,
  ShoppingBasket,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";

interface HeaderProps {
  onMobileMenuOpen?: () => void;
}

export function Header({ onMobileMenuOpen }: HeaderProps) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const displayName = user?.full_name || "Farmer";
  const userDistrict = user?.district
    ? `${user.district}, ${user.state || "Maharashtra"}`
    : `Nashik ${t("nav.apmcHub")}`;
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/marketplace?q=${encodeURIComponent(q)}` : "/marketplace");
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-background/95 backdrop-blur border-b border-border">
      <div className="h-16 px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left Section */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onMobileMenuOpen}
            className="lg:hidden text-foreground hover:bg-muted shrink-0"
            aria-label={t("nav.openMenu")}
          >
            <Menu className="w-6 h-6" />
          </Button>

          <div className="hidden sm:flex items-center gap-2 bg-card border border-border px-3 py-1.5 rounded-full text-xs text-foreground">
            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-semibold truncate max-w-[170px] lg:max-w-none">
              {userDistrict}
            </span>
          </div>
        </div>

        {/* Center Search */}
        <form onSubmit={handleQuickSearch} className="hidden md:flex items-center relative max-w-sm w-full">
          <Search className="w-4 h-4 absolute left-3 text-muted-foreground" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder={t("nav.searchPlaceholder")}
            className="w-full pl-9 pr-4 py-2 bg-card border border-border rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
          />
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/marketplace"
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-bold transition-colors"
          >
            <ShoppingBasket className="w-3.5 h-3.5 text-primary" />
            <span>{t("nav.marketplace")}</span>
          </Link>

          <div className="hidden sm:flex items-center gap-1.5">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>

          {user ? (
            <div className="relative sm:border-l sm:border-border sm:pl-2" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 text-left hover:bg-muted p-1.5 rounded-xl transition-colors"
              >
                <Avatar className="h-8 w-8 border border-primary/40">
                  <AvatarFallback className="bg-[#14452F] text-white font-bold text-xs">
                    {initial}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden sm:flex flex-col">
                  <span className="text-xs font-bold text-foreground truncate max-w-[110px]">
                    {displayName}
                  </span>
                  <span className="text-[10px] text-primary font-semibold">
                    {t("nav.verifiedFarmer")}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-popover text-popover-foreground border border-border rounded-xl shadow-lg py-1 z-50">
                  <div className="px-3 py-2 border-b border-border/60">
                    <p className="text-xs font-bold text-foreground truncate">{displayName}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
                  </div>
                  <Link
                    href="/profile-settings"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-popover-foreground hover:bg-muted"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-primary" />
                    {t("nav.profileSettings")}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-destructive/10 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t("nav.logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-xl bg-[#14452F] dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-[#0E3423]"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
