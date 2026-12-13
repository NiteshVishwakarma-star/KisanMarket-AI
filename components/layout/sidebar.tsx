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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface SidebarProps {
  currentRoute?: string;
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname() || "/dashboard";
  const { user } = useAuth();
  const displayName = user?.full_name || "Farmer";
  const displayDistrict = user?.district || "Nashik";
  const displayState = user?.state || "Maharashtra";
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  const navItems = [
    { label: "Home Storefront", href: "/", icon: Home, badge: null },
    { label: "Marketplace", href: "/marketplace", icon: ShoppingBasket, badge: "Browse" },
    { label: "Farmer Dashboard", href: "/dashboard", icon: LayoutDashboard, badge: null },
    { label: "Market Prices", href: "/market-prices", icon: Store, badge: "APMC" },
    { label: "AI Recommendations", href: "/ai-recommendations", icon: Sparkles, badge: null },
    { label: "Sell Produce", href: "/sell-produce", icon: TrendingUp, badge: "List" },
    { label: "My Listings", href: "/my-listings", icon: Package, badge: "Manage" },
    { label: "AI Assistant", href: "/ai-assistant", icon: Bot, badge: "AI" },
    { label: "Buyers & Deals", href: "/buyers-deals", icon: Users, badge: null },
    { label: "Crop Doctor", href: "/crop-analysis", icon: Stethoscope, badge: "Safe AI" },
    { label: "Weather Intelligence", href: "/weather", icon: CloudSun, badge: null },
    { label: "Verified Schemes", href: "/schemes", icon: Landmark, badge: ".gov.in" },
    { label: "Voice Assistant", href: "/voice-assistant", icon: Mic, badge: "MR/HI" },
    { label: "Farm Calendar", href: "/calendar", icon: Calendar, badge: null },
    { label: "Farm Tasks", href: "/tasks", icon: CheckSquare, badge: null },
    { label: "Profile & Settings", href: "/profile-settings", icon: Settings, badge: null },
  ];

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-[#14452F] text-[#F7F5EE] w-64 shrink-0 border-r border-[#215B3F] select-none",
        className
      )}
    >
      {/* Brand Header */}
      <div className="p-5 border-b border-[#215B3F]">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#2E7D32] flex items-center justify-center text-[#FACC15] shadow-xs group-hover:scale-105 transition-transform">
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
              Sell Smarter. Earn Better.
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
                  ? "bg-[#2E7D32] text-white font-semibold shadow-xs"
                  : "text-[#E6EFE8] hover:bg-[#1B5339] hover:text-white"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "w-4 h-4 transition-colors shrink-0",
                    isActive ? "text-[#FACC15]" : "text-[#CDE0D2] group-hover:text-white"
                  )}
                />
                <span>{item.label}</span>
              </div>

              {item.badge ? (
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                    isActive
                      ? "bg-[#14452F] text-[#FDE68A]"
                      : "bg-[#0E3423] text-[#CDE0D2]"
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
      <div className="mx-3 my-2 p-3 rounded-xl bg-[#0E3423] border border-[#215B3F] text-xs space-y-1">
        <div className="font-semibold text-[#FDE68A]">Active APMC Region</div>
        <p className="text-white font-medium truncate">{displayDistrict} Hub</p>
        <p className="text-[11px] text-[#CDE0D2]">{displayState}</p>
      </div>

      {/* Bottom Profile Section */}
      <div className="p-3 border-t border-[#215B3F] bg-[#0E3423]/60">
        <Link
          href="/profile-settings"
          className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#1B5339] transition-colors"
        >
          <Avatar className="h-9 w-9 border border-[#FACC15]/50">
            <AvatarFallback className="bg-[#2E7D32] text-white font-bold text-xs">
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
