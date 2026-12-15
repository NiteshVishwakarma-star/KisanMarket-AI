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

const EARLY_PREFS_SCRIPT = `(function(){try{var t=localStorage.getItem('kisanmarket-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(d?'dark':'light');r.style.colorScheme=d?'dark':'light';var l=localStorage.getItem('kisanai-language');if(l==='en'||l==='hi'||l==='mr'){r.lang=l;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_PREFS_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background font-sans text-foreground transition-colors duration-200">
        <AuthProvider>
          <ThemeProvider defaultTheme="system" storageKey="kisanmarket-theme">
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
