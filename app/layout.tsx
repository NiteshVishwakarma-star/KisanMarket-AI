import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import OfflineBanner from "@/components/OfflineBanner";
import ErrorBoundary from "@/components/ErrorBoundary";
import "./globals.css";

export const metadata: Metadata = {
  title: "KisanMarket AI — Direct Agriculture Marketplace & Mandi Intelligence",
  description:
    "Connect directly with verified buyers, compare real APMC mandi prices, list farm produce, and get multilingual AI farming guidance across India.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F7F5EE] font-sans text-[#1C241E]">
        <AuthProvider>
          <ThemeProvider defaultTheme="light" storageKey="kisanmarket-theme">
            <LanguageProvider>
              <OfflineBanner />
              <ErrorBoundary>{children}</ErrorBoundary>
            </LanguageProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
