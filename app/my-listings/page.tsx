"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageHeader } from "@/components/common/page-header";
import { MyListingsManager } from "@/components/marketplace/my-listings-manager";
import { useLanguage } from "@/contexts/LanguageContext";
import { Package } from "lucide-react";

export default function MyListingsPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar className="hidden lg:flex" currentRoute="/my-listings" />
      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentRoute="/my-listings"
      />

      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header onMobileMenuOpen={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <PageHeader
            title={t("myListings.title")}
            subtitle={t("myListings.subtitle")}
            badgeText={t("myListings.badge")}
            icon={<Package className="w-4 h-4 text-[#FACC15]" />}
          />

          <MyListingsManager />
        </main>
      </div>
    </div>
  );
}
