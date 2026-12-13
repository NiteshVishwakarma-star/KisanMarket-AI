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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoute?: string;
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname() || "/dashboard";
  const { user } = useAuth();
  const displayName = user?.full_name || "Farmer";
  const displayDistrict = user?.district || "Nashik";
  const displayState = user?.state || "Maharashtra";
  const initial = displayName[0] ? displayName[0].toUpperCase() : "F";

  if (!isOpen) return null;

  const navItems = [
    { label: "Home Storefront", href: "/", icon: Home },
    { label: "Marketplace", href: "/marketplace", icon: ShoppingBasket },
    { label: "Farmer Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Market Prices", href: "/market-prices", icon: Store },
    { label: "AI Recommendations", href: "/ai-recommendations", icon: Sparkles },
    { label: "Sell Produce", href: "/sell-produce", icon: TrendingUp },
    { label: "My Listings", href: "/my-listings", icon: Package },
    { label: "AI Assistant", href: "/ai-assistant", icon: Bot },
    { label: "Buyers & Deals", href: "/buyers-deals", icon: Users },
    { label: "Crop Doctor", href: "/crop-analysis", icon: Stethoscope },
    { label: "Weather Intelligence", href: "/weather", icon: CloudSun },
    { label: "Verified Schemes", href: "/schemes", icon: Landmark },
    { label: "Voice Assistant", href: "/voice-assistant", icon: Mic },
    { label: "Farm Calendar", href: "/calendar", icon: Calendar },
    { label: "Farm Tasks", href: "/tasks", icon: CheckSquare },
    { label: "Profile & Settings", href: "/profile-settings", icon: Settings },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <div
        className="fixed inset-0 bg-[#1C241E]/50 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative flex flex-col w-4/5 max-w-xs bg-[#14452F] text-[#F7F5EE] h-full shadow-2xl z-10 km-drawer-enter">
        <div className="p-4 border-b border-[#215B3F] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2E7D32] flex items-center justify-center text-[#FACC15]">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-base text-white">KisanMarket AI</h2>
              <p className="text-[11px] text-[#CDE0D2]">Sell Smarter. Earn Better.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#CDE0D2] hover:text-white hover:bg-[#1B5339]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 bg-[#0E3423] border-b border-[#215B3F]">
          <div className="flex items-center gap-2 text-xs text-[#FDE68A]">
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="truncate">{displayDistrict} APMC Hub</span>
          </div>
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
                    ? "bg-[#2E7D32] text-white font-semibold"
                    : "text-[#E6EFE8] hover:bg-[#1B5339]"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-[#FACC15]" : "text-[#CDE0D2]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#215B3F] bg-[#0E3423]">
          <Link
            href="/profile-settings"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <Avatar className="h-10 w-10 border border-[#FACC15]/50">
              <AvatarFallback className="bg-[#2E7D32] text-white font-bold">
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
