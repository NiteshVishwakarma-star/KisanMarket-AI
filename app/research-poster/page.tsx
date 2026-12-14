import type { Metadata } from "next";
import { ResearchPosterClient } from "@/components/poster/research-poster-client";

export const metadata: Metadata = {
  title: "ShodhVedh 2026–27 Research Poster | KisanMarket AI",
  description:
    "Interactive 100cm × 100cm ShodhVedh 2026–27 academic research poster for KisanMarket AI with editable sections, scientific diagrams, print mode, PNG and vector PDF export.",
};

export default function ResearchPosterPage() {
  return <ResearchPosterClient />;
}
