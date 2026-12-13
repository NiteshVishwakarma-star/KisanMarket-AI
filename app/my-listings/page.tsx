"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageHeader } from "@/components/common/page-header";
import { MyListingsManager } from "@/components/marketplace/my-listings-manager";
import { Package } from "lucide-react";

export default function MyListingsPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F5EE]">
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
            title="My Produce Listings"
            subtitle="Edit pricing and available stock, pause seasonal inventory, mark lots as sold, or reactivate past listings."
            badgeText="Seller Inventory"
            icon={<Package className="w-4 h-4 text-[#FACC15]" />}
          />

          <MyListingsManager />
        </main>
      </div>
    </div>
  );
}
