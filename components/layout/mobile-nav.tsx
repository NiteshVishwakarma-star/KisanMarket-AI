"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  LayoutDashboard,
  Store,
  Sparkles,
  TrendingUp,
  Bot,
  Users,
  Settings,
  Sprout,
  MapPin,
  ShoppingBasket,
  Home,
  CloudSun,
  Landmark,
  Mic,
  Calendar,
  CheckSquare,
  Stethoscope,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoute?: string;
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname() || "/dashboard";
  const { user } = useAuth();
  const { t } = useLanguage();
  const displayName = user?.full_name || "Farmer";
  const displayDistrict = user?.district || "Nashik";
  const displayState = user?.state || "Maharashtra";
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  if (!isOpen) return null;

  const navItems = [
    { label: t("nav.homeStorefront"), href: "/", icon: Home },
    { label: t("nav.marketplace"), href: "/marketplace", icon: ShoppingBasket },
    { label: t("nav.farmerDashboard"), href: "/dashboard", icon: LayoutDashboard },
    { label: t("nav.cropPrices"), href: "/market-prices", icon: Store },
    { label: t("nav.aiRecommendations"), href: "/ai-recommendations", icon: Sparkles },
    { label: t("nav.sellProduce"), href: "/sell-produce", icon: TrendingUp },
    { label: t("nav.myListings"), href: "/my-listings", icon: Package },
    { label: t("nav.aiAssistant"), href: "/ai-assistant", icon: Bot },
    { label: t("nav.buyersDeals"), href: "/buyers-deals", icon: Users },
    { label: t("nav.cropDoctor"), href: "/crop-analysis", icon: Stethoscope },
    { label: t("nav.weather"), href: "/weather", icon: CloudSun },
    { label: t("nav.schemes"), href: "/schemes", icon: Landmark },
    { label: t("nav.voiceAssistant"), href: "/voice-assistant", icon: Mic },
    { label: t("nav.farmingCalendar"), href: "/calendar", icon: Calendar },
    { label: t("nav.farmTasks"), href: "/tasks", icon: CheckSquare },
    { label: t("nav.profileSettings"), href: "/profile-settings", icon: Settings },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative flex flex-col w-4/5 max-w-xs bg-sidebar text-sidebar-foreground h-full shadow-2xl z-10 km-drawer-enter">
        <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sidebar-primary flex items-center justify-center text-[#FACC15]">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-base text-white">KisanMarket AI</h2>
              <p className="text-[11px] text-[#CDE0D2]">{t("nav.sidebarTagline")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#CDE0D2] hover:text-white hover:bg-sidebar-accent"
            aria-label={t("nav.closeMenu")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 bg-black/25 border-b border-sidebar-border">
          <div className="flex items-center gap-2 text-xs text-[#FDE68A]">
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {displayDistrict} {t("nav.apmcHub")}
            </span>
          </div>
        </div>

        {/* Language & Theme Controls inside Mobile Sidebar */}
        <div className="p-3 border-b border-sidebar-border bg-background/95 text-foreground space-y-3">
          <LanguageSwitcher variant="panel" />
          <ThemeSwitcher variant="panel" />
        </div>

        <div className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-primary text-white font-semibold"
                    : "text-[#E6EFE8] hover:bg-sidebar-accent"
                )}
              >
                <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-[#FACC15]" : "text-[#CDE0D2]")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="p-3 border-t border-sidebar-border bg-black/25">
          <Link
            href="/profile-settings"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <Avatar className="h-10 w-10 border border-[#FACC15]/50">
              <AvatarFallback className="bg-sidebar-primary text-white font-bold">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-white truncate">{displayName}</span>
              <span className="text-xs text-[#CDE0D2] truncate">
                {displayDistrict}, {displayState}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
