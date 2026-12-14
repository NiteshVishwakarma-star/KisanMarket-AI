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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Crop Prices", href: "/market-prices" },
  { label: "Crop Doctor", href: "/crop-analysis" },
  { label: "Weather", href: "/weather" },
  { label: "Schemes", href: "/schemes" },
  { label: "AI Assistant", href: "/ai-assistant" },
];

const ADVISORY_TOOL_LINKS = [
  { label: "Voice Assistant (MR/HI/EN)", href: "/voice-assistant" },
  { label: "KCC Application & Loan Calc", href: "/kcc-application" },
  { label: "Scheme Eligibility Checker", href: "/schemes/eligibility-checker" },
  { label: "Farming Calendar", href: "/calendar" },
  { label: "Daily Farm Tasks", href: "/tasks" },
  { label: "Research Poster (ShodhVedh)", href: "/research-poster" },
  { label: "About Us", href: "/about" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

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
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F3]/95 backdrop-blur-md border-b border-[#DFD9C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group focus:outline-none">
          <div className="w-10 h-10 rounded-xl bg-[#14452F] flex items-center justify-center text-[#FACC15] shadow-xs transition-transform duration-200 group-hover:scale-105">
            <Sprout className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-[#14452F]">
                KisanMarket
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#EAB308]/20 text-[#854D0E] border border-[#EAB308]/40">
                AI
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#4A564D] hidden sm:block">
              Direct Farm-to-Buyer Mandi
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#14452F] text-white"
                    : "text-[#1C241E] hover:bg-[#EFECE2] hover:text-[#14452F]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="relative" ref={toolsRef}>
            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold text-[#1C241E] hover:bg-[#EFECE2] hover:text-[#14452F] whitespace-nowrap transition-colors"
              aria-expanded={toolsOpen}
            >
              <span>More Tools</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {toolsOpen && (
              <div className="absolute left-0 mt-2 w-60 bg-white border border-[#DFD9C8] rounded-2xl shadow-lg py-2 z-50">
                {ADVISORY_TOOL_LINKS.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={() => setToolsOpen(false)}
                    className="block px-4 py-2 text-sm font-medium text-[#1C241E] hover:bg-[#F7F5EE] hover:text-[#14452F]"
                  >
                    {tool.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right Actions: Auth / User Profile + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          {!isLoading && user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <Link href="/sell-produce">
                <Button
                  variant="outline"
                  className="km-btn-press h-10 px-3.5 rounded-xl border-[#14452F]/25 bg-white text-[#14452F] hover:bg-[#EFECE2] font-semibold text-sm gap-1.5"
                >
                  <PlusCircle className="w-4 h-4 text-[#2E7D32]" />
                  <span>Sell Crop</span>
                </Button>
              </Link>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((v) => !v)}
                  className="km-btn-press flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-[#DFD9C8] hover:border-[#14452F]/40 transition-colors"
                  aria-expanded={dropdownOpen}
                >
                  <Avatar className="h-8 w-8 border border-[#2E7D32]/30">
                    <AvatarFallback className="bg-[#14452F] text-white text-xs font-bold">
                      {initial}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-bold text-[#1C241E] max-w-[110px] truncate">
                      {displayName}
                    </span>
                    <span className="text-[11px] text-[#2E7D32] font-medium">
                      {user.district || "Verified Farmer"}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#4A564D]" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DFD9C8] rounded-2xl shadow-lg py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-[#EFECE2]">
                      <p className="text-sm font-bold text-[#1C241E] truncate">{displayName}</p>
                      <p className="text-xs text-[#4A564D] truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#1C241E] hover:bg-[#F7F5EE]"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#14452F]" />
                      <span>Farmer Dashboard</span>
                    </Link>
                    <Link
                      href="/my-listings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#1C241E] hover:bg-[#F7F5EE]"
                    >
                      <Package className="w-4 h-4 text-[#2E7D32]" />
                      <span>My Produce Listings</span>
                    </Link>
                    <Link
                      href="/profile-settings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#1C241E] hover:bg-[#F7F5EE]"
                    >
                      <UserIcon className="w-4 h-4 text-[#2E7D32]" />
                      <span>Profile &amp; Settings</span>
                    </Link>
                    <div className="my-1 border-t border-[#EFECE2]" />
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#B91C1C] hover:bg-red-50 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/login">
                <Button
                  variant="ghost"
                  className="km-btn-press h-10 px-4 rounded-xl text-[#14452F] hover:bg-[#EFECE2] font-semibold text-sm"
                >
                  Log In
                </Button>
              </Link>
              <Link href="/signup">
                <Button className="km-btn-press h-10 px-5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-sm shadow-xs">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2.5 rounded-xl bg-white border border-[#DFD9C8] text-[#1C241E] hover:bg-[#EFECE2]"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>

      {/* Mobile Drawer (rendered outside blurred header so fixed inset-0 covers full viewport) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C241E]/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-[#FAF8F3] h-full shadow-2xl border-r border-[#DFD9C8] flex flex-col z-10 km-drawer-enter">
            <div className="p-4 border-b border-[#DFD9C8] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#14452F] flex items-center justify-center text-[#FACC15]">
                  <Sprout className="w-5 h-5" />
                </div>
                <span className="font-heading font-extrabold text-base text-[#14452F]">
                  KisanMarket AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-[#4A564D] hover:bg-[#EFECE2]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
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
                        ? "bg-[#14452F] text-white"
                        : "text-[#1C241E] hover:bg-[#EFECE2]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-2 border-t border-[#DFD9C8]/70 space-y-1">
                {ADVISORY_TOOL_LINKS.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#1C241E] hover:bg-[#EFECE2]"
                  >
                    {tool.label}
                  </Link>
                ))}
              </div>

              {user && (
                <>
                  <div className="pt-3 mt-3 border-t border-[#DFD9C8] space-y-1.5">
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-[#14452F] bg-white border border-[#DFD9C8]"
                    >
                      <LayoutDashboard className="w-5 h-5" />
                      <span>Farmer Dashboard</span>
                    </Link>
                    <Link
                      href="/sell-produce"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-[#14452F] bg-white border border-[#DFD9C8]"
                    >
                      <PlusCircle className="w-5 h-5 text-[#2E7D32]" />
                      <span>Sell Crop Produce</span>
                    </Link>
                    <Link
                      href="/my-listings"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-[#14452F] bg-white border border-[#DFD9C8]"
                    >
                      <Package className="w-5 h-5 text-[#14452F]" />
                      <span>My Produce Listings</span>
                    </Link>
                    <Link
                      href="/profile-settings"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold text-[#1C241E] hover:bg-[#EFECE2]"
                    >
                      <UserIcon className="w-5 h-5 text-[#2E7D32]" />
                      <span>Profile &amp; Settings</span>
                    </Link>
                  </div>
                </>
              )}
            </nav>

            <div className="p-4 border-t border-[#DFD9C8] bg-white">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-[#2E7D32]/40">
                      <AvatarFallback className="bg-[#14452F] text-white font-bold">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C241E] truncate">{displayName}</p>
                      <p className="text-xs text-[#4A564D] truncate">{user.district || "India"}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="w-full h-11 rounded-xl border-red-200 text-[#B91C1C] hover:bg-red-50 font-semibold gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="outline"
                      className="w-full h-11 rounded-xl border-[#14452F]/30 text-[#14452F] font-semibold"
                    >
                      Log In
                    </Button>
                  </Link>
                  <Link href="/signup" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full h-11 rounded-xl bg-[#14452F] text-white font-semibold">
                      Sign Up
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
