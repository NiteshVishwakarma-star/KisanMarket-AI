"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  Sparkles,
  TrendingUp,
  Bot,
  Users,
  Settings,
  Sprout,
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

interface SidebarProps {
  currentRoute?: string;
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname() || "/dashboard";
  const { user } = useAuth();
  const { t } = useLanguage();
  const displayName = user?.full_name || "Farmer";
  const displayDistrict = user?.district || "Nashik";
  const displayState = user?.state || "Maharashtra";
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  const navItems = [
    { label: t("nav.homeStorefront"), href: "/", icon: Home, badge: null },
    { label: t("nav.marketplace"), href: "/marketplace", icon: ShoppingBasket, badge: null },
    { label: t("nav.farmerDashboard"), href: "/dashboard", icon: LayoutDashboard, badge: null },
    { label: t("nav.cropPrices"), href: "/market-prices", icon: Store, badge: "APMC" },
    { label: t("nav.aiRecommendations"), href: "/ai-recommendations", icon: Sparkles, badge: null },
    { label: t("nav.sellProduce"), href: "/sell-produce", icon: TrendingUp, badge: null },
    { label: t("nav.myListings"), href: "/my-listings", icon: Package, badge: null },
    { label: t("nav.aiAssistant"), href: "/ai-assistant", icon: Bot, badge: "AI" },
    { label: t("nav.buyersDeals"), href: "/buyers-deals", icon: Users, badge: null },
    { label: t("nav.cropDoctor"), href: "/crop-analysis", icon: Stethoscope, badge: null },
    { label: t("nav.weather"), href: "/weather", icon: CloudSun, badge: null },
    { label: t("nav.schemes"), href: "/schemes", icon: Landmark, badge: ".gov.in" },
    { label: t("nav.voiceAssistant"), href: "/voice-assistant", icon: Mic, badge: "MR/HI" },
    { label: t("nav.farmingCalendar"), href: "/calendar", icon: Calendar, badge: null },
    { label: t("nav.farmTasks"), href: "/tasks", icon: CheckSquare, badge: null },
    { label: t("nav.profileSettings"), href: "/profile-settings", icon: Settings, badge: null },
  ];

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-sidebar text-sidebar-foreground w-64 shrink-0 border-r border-sidebar-border select-none",
        className
      )}
    >
      {/* Brand Header */}
      <div className="p-5 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-sidebar-primary flex items-center justify-center text-[#FACC15] shadow-xs group-hover:scale-105 transition-transform">
            <Sprout className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight text-white font-heading">
                KisanMarket
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 bg-[#EAB308]/20 text-[#FDE68A] rounded border border-[#EAB308]/40">
                AI
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#CDE0D2]">
              {t("nav.sidebarTagline")}
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors group",
                isActive
                  ? "bg-sidebar-primary text-white font-semibold shadow-xs"
                  : "text-[#E6EFE8] hover:bg-sidebar-accent hover:text-white"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "w-4 h-4 transition-colors shrink-0",
                    isActive ? "text-[#FACC15]" : "text-[#CDE0D2] group-hover:text-white"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>

              {item.badge ? (
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0",
                    isActive
                      ? "bg-[#14452F] text-[#FDE68A]"
                      : "bg-black/25 text-[#CDE0D2]"
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {/* Location Info */}
      <div className="mx-3 my-2 p-3 rounded-xl bg-black/25 border border-sidebar-border text-xs space-y-1">
        <div className="font-semibold text-[#FDE68A]">{t("nav.apmcHub")}</div>
        <p className="text-white font-medium truncate">{displayDistrict}</p>
        <p className="text-[11px] text-[#CDE0D2]">{displayState}</p>
      </div>

      {/* Bottom Profile Section */}
      <div className="p-3 border-t border-sidebar-border bg-black/20">
        <Link
          href="/profile-settings"
          className="flex items-center gap-3 p-2 rounded-xl hover:bg-sidebar-accent transition-colors"
        >
          <Avatar className="h-9 w-9 border border-[#FACC15]/50">
            <AvatarFallback className="bg-sidebar-primary text-white font-bold text-xs">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-white truncate">{displayName}</span>
            <span className="text-[11px] text-[#CDE0D2] truncate">
              {displayDistrict}, {displayState}
            </span>
          </div>
        </Link>
      </div>
    </aside>
  );
}
