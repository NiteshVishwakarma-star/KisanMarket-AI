"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { PageHeader } from "@/components/common/page-header";
import { ChatMessageBubble } from "@/components/assistant/chat-message-bubble";
import { SuggestionChips } from "@/components/assistant/suggestion-chips";
import { VoiceButton } from "@/components/common/voice-button";
import { DealBookingModal } from "@/components/common/deal-booking-modal";
import { MOCK_CHAT_MESSAGES, ChatMessage } from "@/lib/mock-data";
import { aiAssistantService } from "@/lib/services/ai-assistant-service";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { Bot, Send, Globe, Sparkles, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function AIAssistantContent() {
  const { user } = useAuth();
  const { language, changeLanguage, t } = useLanguage();
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt") || "";

  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_CHAT_MESSAGES);
  const [inputQuery, setInputQuery] = useState(initialPrompt);
  const activeLang: "HI" | "EN" | "MR" =
    language === "mr" ? "MR" : language === "en" ? "EN" : "HI";
  const [isTyping, setIsTyping] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<any>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInputQuery(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: `MSG-${Date.now()}`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      language: activeLang,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsTyping(true);

    try {
      const userCrop = user?.crops ? user.crops.split(",")[0].trim() : "Tomato";
      const userDistrict = user?.district || "Nashik";
      const userName = user?.full_name || "Farmer";

      const apiResult = await aiAssistantService.askAdvisoryBot(
        textToSend,
        userCrop,
        userDistrict,
        userName,
        user?.state,
        user?.farm_size,
        user?.crops
      );
      setIsTyping(false);

      if (apiResult && apiResult.advice) {
        const aiMsg: ChatMessage = {
          id: `MSG-AI-${Date.now()}`,
          sender: "assistant",
          text: apiResult.advice,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          language: activeLang,
        };
        setMessages((prev) => [...prev, aiMsg]);
        return;
      }
    } catch {
      // Fallback
    }

    setIsTyping(false);

    let aiText =
      "Backend advisory engine is currently offline. Based on our local APMC dataset, APMC Pune Tomato modal rate is ₹2,700/quintal (₹27.00/kg) and APMC Lasalgaon Onion is ₹1,950/quintal (₹19.50/kg).";
    let hasCard = false;

    if (
      textToSend.toLowerCase().includes("500") ||
      textToSend.includes("कहाँ") ||
      textToSend.toLowerCase().includes("where")
    ) {
      aiText =
        "आपके 500 किलो उत्पाद के लिए मुंबई वाशी और पुणे APMC मंडी के ताज़ा भावों की तुलना करें। अनुमानित शुद्ध प्राप्ति ₹12,300 तक हो सकती है।";
      hasCard = true;
    } else if (
      textToSend.includes("भाव") ||
      textToSend.toLowerCase().includes("rate") ||
      textToSend.toLowerCase().includes("price")
    ) {
      aiText =
        "APMC रिकॉर्ड के अनुसार:\n1. APMC Pune (Tomato): ₹2,700/क्विंटल (₹27/किग्रा)\n2. APMC Lasalgaon (Onion): ₹1,950/क्विंटल (₹19.50/किग्रा)\n3. APMC Jalgaon (Banana): ₹1,400/क्विंटल (₹14/किग्रा)";
    }

    const aiMsg: ChatMessage = {
      id: `MSG-AI-${Date.now()}`,
      sender: "assistant",
      text: aiText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      language: activeLang,
      recommendationCard: hasCard
        ? {
            marketName: "Mumbai Vashi APMC",
            netRealization: 12300,
            pricePerKg: 27.0,
            transportCost: 950,
            demandLevel: "Very High",
            qualityMatch: "Grade A Match",
          }
        : undefined,
    };

    setMessages((prev) => [...prev, aiMsg]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-5">
        <PageHeader
          title={t("assistant.title")}
          subtitle={t("assistant.subtitle")}
          badgeText={t("assistant.badge")}
          icon={<Bot className="w-4 h-4 text-[#FACC15]" />}
          actionButton={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => setMessages([])}
                variant="outline"
                size="sm"
                className="h-9 px-3 text-xs text-white hover:bg-[#0E3423] border-[#215B3F] bg-[#0E3423]/70 rounded-xl gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t("assistant.clearChat")}</span>
              </Button>

              <div className="flex items-center gap-1 bg-[#0E3423] p-1 rounded-xl border border-[#215B3F]">
                <Globe className="w-3.5 h-3.5 text-[#FACC15] ml-1.5" />
                {(["HI", "EN", "MR"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => changeLanguage(lang.toLowerCase())}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      activeLang === lang
                        ? "bg-[#EAB308] text-[#1C241E]"
                        : "text-[#CDE0D2] hover:text-white"
                    }`}
                  >
                    {lang === "HI" ? "हिंदी" : lang === "EN" ? "English" : "मराठी"}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        <div className="flex-1 min-h-[380px] max-h-[520px] overflow-y-auto p-5 bg-card rounded-3xl border border-border space-y-4 shadow-2xs">
          {messages.length === 0 ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center p-6 space-y-2">
              <Bot className="w-10 h-10 text-[#14452F] opacity-70" />
              <p className="text-base font-bold text-[#1C241E]">
                Namaste {user?.full_name || "Farmer"}! Ask me about today&apos;s mandi rates or buyer matches.
              </p>
              <p className="text-xs text-[#4A564D] max-w-sm">
                Active district context: {user?.district || "Nashik"} • Primary crop:{" "}
                {user?.crops || "Tomato / Red Onion"}
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="space-y-2">
                <ChatMessageBubble message={msg} />
                {msg.recommendationCard && (
                  <div className="max-w-3xl mr-auto pl-11">
                    <Button
                      type="button"
                      onClick={() => {
                        setSelectedDeal(msg.recommendationCard);
                        setBookingModalOpen(true);
                      }}
                      className="bg-[#14452F] hover:bg-[#0E3423] text-white font-bold text-xs h-10 px-4 rounded-xl gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock Recommended Deal (₹12,300 Net)</span>
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}

          {isTyping && (
            <div className="max-w-xs mr-auto pl-11">
              <div className="p-3 bg-muted rounded-2xl text-xs text-[#14452F] dark:text-emerald-300 font-semibold flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-primary animate-spin" />
                <span>{t("assistant.thinking")}</span>
              </div>
            </div>
          )}
        </div>

        <SuggestionChips onSelectPrompt={(text) => handleSendMessage(text)} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2.5 bg-card p-2.5 rounded-2xl border border-border shadow-xs"
        >
          <VoiceButton onTranscript={(text) => handleSendMessage(text)} />

          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={t("assistant.inputPlaceholder")}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none px-2"
          />

          <Button
            type="submit"
            className="km-btn-press bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm h-11 px-5 rounded-xl gap-1.5 shrink-0"
          >
            <span>{t("assistant.sendBtn")}</span>
            <Send className="w-4 h-4" />
          </Button>
        </form>

        <DealBookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          dealData={selectedDeal}
        />
      </main>

      <SiteFooter />
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AIAssistantContent />
    </Suspense>
  );
}
