import { PosterConfig, PosterThemePalette } from "./poster-types";

export const POSTER_PALETTES: PosterThemePalette[] = [
  {
    id: "shodhvedh_academic",
    name: "Academic Dark Green, White & Orange (Default)",
    primary: "#14452F",
    lightGreen: "#EDF5EE",
    surface: "#FFFFFF",
    background: "#F4F8F4",
    accent: "#C2410C",
    text: "#18221B",
    mutedText: "#47584D",
    border: "#B7CEBE",
    chartColors: {
      barPrimary: "#14452F",
      barSecondary: "#2E7D32",
      highlightOrange: "#C2410C",
      pieColors: [
        "#14452F",
        "#2E7D32",
        "#C2410C",
        "#D97706",
        "#3B7A57",
        "#689F38",
        "#0F766E",
        "#4D7C0F",
        "#78716C",
      ],
    },
  },
  {
    id: "emerald_print",
    name: "High-Contrast Print White & Green",
    primary: "#0F3D28",
    lightGreen: "#E8F2EA",
    surface: "#FFFFFF",
    background: "#FFFFFF",
    accent: "#B45309",
    text: "#111827",
    mutedText: "#4B5563",
    border: "#CBD5E1",
    chartColors: {
      barPrimary: "#0F3D28",
      barSecondary: "#15803D",
      highlightOrange: "#B45309",
      pieColors: [
        "#0F3D28",
        "#15803D",
        "#B45309",
        "#EA580C",
        "#166534",
        "#22C55E",
        "#047857",
        "#65A30D",
        "#64748B",
      ],
    },
  },
  {
    id: "sage_contrast",
    name: "Soft Sage & Amber Highlight",
    primary: "#1B4332",
    lightGreen: "#E9F1EC",
    surface: "#FFFFFF",
    background: "#F1F6F2",
    accent: "#D97706",
    text: "#1B241E",
    mutedText: "#4A5950",
    border: "#A3BFA8",
    chartColors: {
      barPrimary: "#1B4332",
      barSecondary: "#40916C",
      highlightOrange: "#D97706",
      pieColors: [
        "#1B4332",
        "#2D6A4F",
        "#D97706",
        "#C2410C",
        "#40916C",
        "#52B788",
        "#0F766E",
        "#74C69D",
        "#52525B",
      ],
    },
  },
];

export const DEFAULT_POSTER_CONFIG: PosterConfig = {
  header: {
    projectTitle: "KISANMARKET AI",
    subtitle: "A Digital Marketplace for Mandi-Price Discovery and Buyer Matching",
    category: "Category: IV – Agriculture and Animal Husbandry",
    level: "Level: 1 – Undergraduate (UG)",
    codeNumber: "",
    liveUrl: "https://kisan-market-ai.vercel.app",
  },
  palette: POSTER_PALETTES[0],
  fontScale: "standard",
  showCornerSafeZones: true,
  infographics: {
    datasetStats: [
      { label: "Active Lots (DB)", value: "15", sub: "Seeded Supabase Catalog" },
      { label: "Crops Tracked", value: "9 Crops", sub: "6 Produce Categories" },
      { label: "District Coverage", value: "11", sub: "MH & MP Markets" },
      { label: "APMC CSV Records", value: "15 Rows", sub: "2026-08-25 to 2026-09-01" },
      { label: "Verified API Routes", value: "41", sub: "60 Built Next.js Routes" },
      { label: "Preliminary k6 Test", value: "3,753 Reqs", sub: "0% Errors | 2.15s p95" },
    ],
    farmerBenefits: [
      {
        title: "Centralized Market Visibility",
        detail: "Combines APMC benchmark tables, Net Return Calculator, and produce listings in one portal.",
      },
      {
        title: "Buyer Discovery Support",
        detail: "Structured filters let regional buyers locate lots by crop, grade, district, and price.",
      },
      {
        title: "Self-Service Listing Control",
        detail: "Edit price/stock, pause/reactivate, or mark lots sold via /my-listings with duplicate blocks.",
      },
      {
        title: "Protected Contact Privacy",
        detail: "Enquiries route into product_inquiries without leaking phone or email on public cards.",
      },
      {
        title: "Multilingual Guided Help",
        detail: "English, Hindi, and Marathi advisory views with safe rule-based offline fallbacks.",
      },
      {
        title: "Organized Workflow",
        detail: "Replaces ad-hoc messages with filterable marketplace records and inquiry status tracking.",
      },
    ],
    farmerJourneySteps: [
      "Farmer",
      "Checks Market Information",
      "Explores Buyers",
      "Creates Listing",
      "Receives Enquiries",
      "Makes Informed Decision",
    ],
    frontendJourneySteps: [
      "Login / Signup",
      "Dashboard",
      "Explore Marketplace",
      "Compare Prices",
      "Manage Listings",
      "Buyer Enquiries",
    ],
    developerOutcomes: [
      { area: "Full-Stack Architecture", gain: "Built 165 TS/TSX & 10 JS/JSX Next.js 16 modules + 41 API routes." },
      { area: "PostgreSQL & RLS", gain: "Designed farmer_profiles, marketplace_products & partial unique indexes." },
      { area: "Auth & Access Control", gain: "Implemented SSR Supabase cookie auth & server-side 403 ownership checks." },
      { area: "Data Integrity", gain: "Solved duplicate-submission race conditions with idempotency_key + 409 flows." },
      { area: "AI Guardrails", gain: "Built Gemini advisory wrappers with prompt sandboxing & safe fallbacks." },
      { area: "Visualization & Evaluation", gain: "Constructed Recharts views, k6 load testing, & research traceability." },
      { area: "Git & Production Ops", gain: "Managed branches, conflict merges, Vercel builds & live browser debugging." },
      { area: "Agri Domain Insight", gain: "Mapped APMC modal rates, freight margins, and smallholder information gaps." },
    ],
    architectureNodes: {
      client: "1. Farmer / Buyer Browser (Desktop 1440px & Mobile 390px)",
      frontend: "2. Frontend: Next.js 16.3.4 (App Router) + React 19 + Tailwind CSS 4",
      api: "3. Next.js API Routes (/api/marketplace, /api/market-prices, /api/crop-analysis)",
      auth: "4. Authentication & SSR Route Guard (Supabase Auth + middleware.ts)",
      database: "5. Supabase PostgreSQL DB (3 Core Tables + Unique Active-Lot Index)",
      rls: "6. Row-Level Security (Owner auth.uid() = seller_id | Active Public Read)",
      fastapi: "7. FastAPI / Python Analytics Sidecar (backend/workhim.py + mandi_data.csv)",
      gemini: "8. Gemini AI Wrapper + Rule-Based Fallbacks (Rate-Limited & Sandboxed)",
    },
    backendRequestFlow: [
      "Client Request -> Next.js Middleware Session Refresh",
      "API Route Validation -> Rate Limit + Auth User Check",
      "Read: PostgREST Indexed SQL + Deterministic Sort",
      "Write: Idempotency Check + Active Fingerprint Guard",
      "Optional AI/Sidecar: Key Check -> Live Call or Safe Fallback",
      "Typed JSON Response + No Public Seller PII",
    ],
    references: [
      "[1] Hevner, A. R. et al. (2004). Design Science in IS Research. MIS Quarterly, 28(1), 75–105.",
      "[2] Supabase Documentation: PostgreSQL Row-Level Security & SSR Cookie Authentication.",
      "[3] Next.js 16 App Router Documentation & Vercel Serverless Deployment Architecture.",
      "[4] Directorate of Marketing & Inspection (Agmarknet / data.gov.in) Reference Price Schema.",
    ],
  },
  tables: {
    problemComparison: {
      title: "Table 1. Farmer Challenges vs. Verified Platform Support",
      headers: ["Farmer Challenge", "KisanMarket AI Support", "Codebase Status"],
      rows: [
        {
          id: "pc-1",
          cells: [
            "Fragmented market information",
            "Centralized discovery across /marketplace & /market-prices",
            "Implemented",
          ],
        },
        {
          id: "pc-2",
          cells: [
            "Difficulty comparing mandi prices",
            "APMC modal comparison table & Net Return Calculator",
            "Implemented (CSV/Ref)",
          ],
        },
        {
          id: "pc-3",
          cells: [
            "Difficulty discovering buyers",
            "Filterable buyer directory & Haversine match API",
            "Partially Implemented",
          ],
        },
        {
          id: "pc-4",
          cells: [
            "Repeated / duplicate listings",
            "My Listings, Edit Modal, idempotency & DB unique index",
            "Implemented & Verified",
          ],
        },
        {
          id: "pc-5",
          cells: [
            "Limited digital & crop guidance",
            "Crop Doctor, KCC & Schemes with offline fallbacks",
            "Implemented (Fallback)",
          ],
        },
      ],
    },
    frontendTech: {
      title: "Table 2. Verified Frontend Technology Stack",
      headers: ["Technology", "Verified Version / Scope", "Architectural Role"],
      rows: [
        {
          id: "ft-1",
          cells: ["Next.js", "v16.3.4 (Turbopack)", "App Router SSR, file-system routing (60 routes) & API proxy"],
        },
        {
          id: "ft-2",
          cells: ["React", "v19.2.8", "Interactive UI components, forms, modals & client hooks"],
        },
        {
          id: "ft-3",
          cells: ["TypeScript & JS", "TS v5 (165 TS/TSX, 10 JS/JSX)", "Typed contracts, form validation & legacy tool pages"],
        },
        {
          id: "ft-4",
          cells: ["Tailwind CSS + Recharts", "Tailwind v4, Recharts v3.10.1", "Responsive styling & interactive market/evaluation charts"],
        },
      ],
    },
    backendTech: {
      title: "Table 3. Verified Backend & Security Components",
      headers: ["Component", "Verified Implementation", "Technical Function"],
      rows: [
        {
          id: "bt-1",
          cells: ["Next.js API Routes", "41 endpoints under app/api/", "Handles marketplace CRUD, enquiries, mandi CSV, schemes & AI checks"],
        },
        {
          id: "bt-2",
          cells: ["Supabase Auth + SSR", "@supabase/ssr + middleware.ts", "Manages hashed credentials, cookie sessions & protected route redirects"],
        },
        {
          id: "bt-3",
          cells: ["PostgreSQL Database", "farmer_profiles, marketplace_products, product_inquiries", "Relational persistence with B-tree & partial unique duplicate indexes"],
        },
        {
          id: "bt-4",
          cells: ["Row-Level Security", "PostgreSQL RLS policies", "Restricts profile/product writes to auth.uid(); hides non-active lots"],
        },
        {
          id: "bt-5",
          cells: ["FastAPI Sidecar (Local)", "backend/workhim.py + Pandas", "Computes Haversine mandi proximity & CSV trends when running locally"],
        },
        {
          id: "bt-6",
          cells: ["Gemini AI + Fallback", "@google/generative-ai v0.24.1", "Sanitized symptom guidance; uses structured rules when key is absent"],
        },
      ],
    },
    featureMatrix: {
      title: "Table 4. Audited Platform Feature Verification Matrix",
      headers: ["Feature", "Purpose", "User Benefit", "Status"],
      rows: [
        {
          id: "fm-1",
          cells: ["Farmer Dashboard", "Personal profile & lot summary", "Quick access to profile, lots & links", "Partially Implemented"],
        },
        {
          id: "fm-2",
          cells: ["Marketplace Listings", "Publish & browse active crops", "Visible regional catalog without duplicates", "Implemented"],
        },
        {
          id: "fm-3",
          cells: ["Search & Filters", "SQL query by crop, price, district", "Fast narrowing via PostgREST pagination", "Implemented"],
        },
        {
          id: "fm-4",
          cells: ["Mandi Price Info", "View APMC modal prices & Net Calc", "Compares transport costs vs local mandi", "Implemented"],
        },
        {
          id: "fm-5",
          cells: ["My Listings", "Manage Active/Paused/Sold stock", "Prevents stale or repeated lot postings", "Implemented"],
        },
        {
          id: "fm-6",
          cells: ["Edit & Archive Listings", "Owner-only PATCH & soft-archive", "Safe stock/price updates preserving ID", "Implemented"],
        },
        {
          id: "fm-7",
          cells: ["Buyer Enquiries", "Private inquiry submission form", "Avoids public phone/email exposure", "Implemented"],
        },
        {
          id: "fm-8",
          cells: ["AI Crop Analysis", "Symptom check & safe next steps", "Offline non-diagnostic guidance & KVK info", "Implemented"],
        },
        {
          id: "fm-9",
          cells: ["Buyer Matching", "District & crop quantity scoring", "Connects to FastAPI or reference buyers", "Partially Implemented"],
        },
        {
          id: "fm-10",
          cells: ["Govt. Schemes Info", "Multilingual .gov.in scheme finder", "Single-place eligibility & official links", "Implemented"],
        },
      ],
    },
    datasetSources: {
      title: "Table 5. Repository Datasets & Source Scope",
      headers: ["Source", "Table / File", "Crops", "Coverage", "Records", "Period / Limitations"],
      rows: [
        {
          id: "ds-1",
          cells: [
            "Supabase DB",
            "marketplace_products",
            "9 crops (6 cat.)",
            "11 districts (MH, MP)",
            "15 active (2 archived)",
            "Seeded catalog (2026-12); not live farm volume",
          ],
        },
        {
          id: "ds-2",
          cells: [
            "Supabase DB",
            "product_inquiries",
            "Onion, Banana",
            "Nashik, Jalgaon",
            "2 records",
            "Test inquiries (2026-12); pending field volume",
          ],
        },
        {
          id: "ds-3",
          cells: [
            "Local CSV",
            "backend/mandi_data.csv",
            "Tomato, Onion, Cotton, Banana",
            "9 APMCs (5 MH dist.)",
            "15 rows",
            "2026-08-25 to 2026-09-01; static historical sample",
          ],
        },
        {
          id: "ds-4",
          cells: [
            "Reference Code",
            "lib/mandi/referenceDataset.ts",
            "Multi-crop ref.",
            "Selected APMC hubs",
            "Curated snapshot",
            "Snapshot 2025-11-04; fallback when no data.gov key",
          ],
        },
      ],
    },
    evaluationResults: {
      title: "Table 6. Verified Testing & Preliminary Evaluation Evidence",
      headers: ["Test Method", "Load / Scope", "Metrics", "Error / Outcome", "Environment & Limitations"],
      rows: [
        {
          id: "ev-1",
          cells: [
            "Preliminary k6 Script (Team-Reported)",
            "100 max VUs, 3,753 requests",
            "p95 = 2.15 s (2,150 ms)",
            "0.00% HTTP errors",
            "Deployed /api/marketplace; exceeds <500ms target; raw export not saved",
          ],
        },
        {
          id: "ev-2",
          cells: [
            "filter_correctness.mjs",
            "Category, price, empty & pagination",
            "Disjoint page slices",
            "Passed (exit 0)",
            "Executed directly against live Vercel API; checks API behavior only",
          ],
        },
        {
          id: "ev-3",
          cells: [
            "PostgreSQL SQL + RLS Tests",
            "Dup index, idempotency, cross-user",
            "15 active, 2 archived",
            "Cross-user UPDATE = 0 rows",
            "Tested on live Supabase project bxsjhqcgxeqnikrhgtms with test users",
          ],
        },
        {
          id: "ev-4",
          cells: [
            "Next.js Typecheck & Build",
            "165 TS/TSX files, 60 routes",
            "Clean production bundle",
            "tsc = 0, eslint = 0",
            "Build verification only; does not measure real farmer usability",
          ],
        },
        {
          id: "ev-5",
          cells: [
            "SUS Usability Survey",
            "research/sus_questionnaire.md",
            "10-item instrument",
            "Planned / Not Run",
            "Prepared for future farmer field study (0 participants tested yet)",
          ],
        },
      ],
    },
    limitationsFuture: {
      title: "Table 7. Current Prototype Limitations & Future Research Scope",
      headers: ["Current Limitations", "Future Scope"],
      rows: [
        {
          id: "lf-1",
          cells: [
            "Limited seeded dataset (15 active lots; 15 CSV mandi rows)",
            "Expand crop varieties and integrate verified live Agmarknet / data.gov.in feeds",
          ],
        },
        {
          id: "lf-2",
          cells: [
            "No real-world farmer field trial or SUS usability scores yet",
            "Conduct structured field usability study (n >= 30 farmers) using SUS survey",
          ],
        },
        {
          id: "lf-3",
          cells: [
            "Preliminary k6 p95 response time (2.15 s) exceeds 500 ms target",
            "Introduce edge caching, pooled queries & production APM monitoring",
          ],
        },
        {
          id: "lf-4",
          cells: [
            "Live Weather & Gemini APIs require production env keys (fallbacks active)",
            "Provision production secrets & validate multilingual voice UX on low-end phones",
          ],
        },
        {
          id: "lf-5",
          cells: [
            "Buyer matching relies on mock buyer fallback when FastAPI sidecar is offline",
            "Migrate buyer matching cleanly into verified serverless Postgres queries",
          ],
        },
      ],
    },
  },
  sections: [
    // COLUMN 1
    {
      id: "sec-a",
      code: "A",
      title: "Project Overview & Dataset Snapshot",
      column: 1,
      order: 1,
      visible: true,
      optional: false,
      summary:
        "KisanMarket AI is a bilingual web platform integrating APMC mandi-price viewing, direct crop listing, duplicate-safe inventory management, privacy-preserving buyer enquiries, and fallback-resilient AI agricultural guidance for smallholder farmers and buyers.",
      bullets: [
        "Intended Users: Smallholder farmers listing harvests and regional produce buyers browsing graded lots.",
        "Core Purpose: Replace disconnected price checking, repeated manual listings, and risky public phone-number sharing with one verified workflow.",
      ],
      visualKey: "dataset_infographic",
    },
    {
      id: "sec-b",
      code: "B",
      title: "Farmer Problems & Platform Benefits",
      column: 1,
      order: 2,
      visible: true,
      optional: false,
      summary:
        "Direct comparison of observed agricultural marketplace friction against verified codebase capabilities (distinguishing implemented controls from sidecar-dependent features).",
      bullets: [],
      visualKey: "problem_solution_table",
    },
    {
      id: "sec-d",
      code: "D",
      title: "Frontend Technology & User Journey",
      column: 1,
      order: 3,
      visible: true,
      optional: false,
      summary:
        "Client tier verified across 165 TypeScript/TSX and 10 JSX modules with responsive desktop/mobile layouts and client debounce filtering.",
      bullets: [],
      visualKey: "frontend_stack_journey",
    },
    {
      id: "sec-i",
      code: "I",
      title: "How KisanMarket AI Helps Farmers",
      column: 1,
      order: 4,
      visible: true,
      optional: false,
      summary:
        "Practical workflow support without unmeasured profit or guaranteed-buyer claims.",
      bullets: [],
      visualKey: "farmer_benefits_journey",
    },
    {
      id: "sec-j",
      code: "J",
      title: "Developer Learning & Project Outcomes",
      column: 1,
      order: 5,
      visible: true,
      optional: true,
      summary:
        "Technical engineering and research competencies gained by building, debugging, securing, and evaluating this full-stack system.",
      bullets: [],
      visualKey: "developer_learning_infographic",
    },

    // COLUMN 2
    {
      id: "sec-c",
      code: "C",
      title: "Complete System Architecture",
      column: 2,
      order: 1,
      visible: true,
      optional: false,
      summary:
        "Hybrid architecture separating browser presentation, serverless Next.js API routes, Supabase PostgreSQL Row-Level Security, optional local FastAPI analytics, and safety-guarded Gemini inference.",
      bullets: [
        "All public reads omit seller phone/email; owner writes require authenticated JWT matched against seller_id.",
      ],
      visualKey: "system_architecture_diagram",
    },
    {
      id: "sec-e",
      code: "E",
      title: "Backend Architecture & Request Pipeline",
      column: 2,
      order: 2,
      visible: true,
      optional: false,
      summary:
        "Serverless API layer enforces validation, rate limiting, idempotent writes, active-lot uniqueness, and clean fallback degradation.",
      bullets: [],
      visualKey: "backend_architecture_table",
    },
    {
      id: "sec-f",
      code: "F",
      title: "Major Platform Feature Verification Matrix",
      column: 2,
      order: 3,
      visible: true,
      optional: false,
      summary:
        "Honest feature audit against current C:/Users/Naveen/kisanmarket-ai source code (excluding unverified marketing claims).",
      bullets: [],
      visualKey: "feature_matrix_progress",
    },

    // COLUMN 3
    {
      id: "sec-g1",
      code: "G1",
      title: "Crop-Wise APMC Mandi Price Comparison",
      column: 3,
      order: 1,
      visible: true,
      optional: false,
      summary:
        "Latest modal mandi rates extracted verbatim from repository dataset backend/mandi_data.csv (15 observations across 5 districts).",
      bullets: [],
      visualKey: "mandi_bar_chart",
    },
    {
      id: "sec-g2",
      code: "G2",
      title: "Active Crop Distribution & District Coverage",
      column: 3,
      order: 2,
      visible: true,
      optional: false,
      summary:
        "Live distribution of the 15 deduplicated active listings in Supabase PostgreSQL across 9 crops and 11 districts (seeded prototype catalog).",
      bullets: [],
      visualKey: "crop_pie_chart",
    },
    {
      id: "sec-g3",
      code: "G3",
      title: "District-Wise Marketplace Distribution",
      column: 3,
      order: 3,
      visible: true,
      optional: false,
      summary:
        "Horizontal breakdown of active seeded listings across 11 agricultural districts in Maharashtra and Madhya Pradesh.",
      bullets: [],
      visualKey: "district_hbar_chart",
    },
    {
      id: "sec-h",
      code: "H",
      title: "Dataset & Data Sources Summary",
      column: 3,
      order: 4,
      visible: true,
      optional: false,
      summary:
        "Exact file/table lineage, record counts, collection dates, and explicit coverage limits.",
      bullets: [],
      visualKey: "dataset_summary_table",
    },
    {
      id: "sec-k",
      code: "K",
      title: "Evaluation & System Performance",
      column: 3,
      order: 5,
      visible: true,
      optional: false,
      summary:
        "Combines preliminary team-reported k6 load testing with repeatable API correctness, SQL RLS isolation, and TypeScript/Next.js build checks.",
      bullets: [],
      visualKey: "evaluation_table",
    },
    {
      id: "sec-l",
      code: "L",
      title: "Limitations & Future Scope",
      column: 3,
      order: 6,
      visible: true,
      optional: false,
      summary:
        "Current prototype constraints paired with actionable engineering and field research priorities.",
      bullets: [],
      visualKey: "limitations_future_table",
    },
    {
      id: "sec-m",
      code: "M",
      title: "Conclusion",
      column: 3,
      order: 7,
      visible: true,
      optional: false,
      summary:
        "KisanMarket AI demonstrates how server-filtered crop discovery, APMC net-margin comparison, PostgreSQL Row-Level Security, duplicate-safe listing management, and fallback-resilient AI guidance can operate within one unified web platform—establishing a documented engineering foundation for upcoming farmer field studies and latency optimization.",
      bullets: [
        "Core Artifact Verified: Live at https://kisan-market-ai.vercel.app (60 routes, Supabase RLS, 15 active deduplicated catalog rows).",
      ],
    },
  ],
  charts: {
    mandiPriceBar: {
      title: "Chart 1. APMC Modal Price Comparison (₹/Quintal)",
      xAxisLabel: "Crop & APMC Hub (2026-09-01)",
      yAxisLabel: "Modal Price (INR/qtl)",
      unit: "₹/qtl",
      source: "backend/mandi_data.csv (15 rows, 2026-08-25 to 2026-09-01)",
      data: [
        { id: "m1", label: "Cotton (Nagpur)", value: 6200, unit: "₹/qtl" },
        { id: "m2", label: "Cotton (Amravati)", value: 6150, unit: "₹/qtl" },
        { id: "m3", label: "Tomato (Pune)", value: 2700, unit: "₹/qtl" },
        { id: "m4", label: "Tomato (Shirur)", value: 2500, unit: "₹/qtl" },
        { id: "m5", label: "Tomato (Baramati)", value: 2450, unit: "₹/qtl" },
        { id: "m6", label: "Onion (Pune)", value: 2050, unit: "₹/qtl" },
        { id: "m7", label: "Onion (Lasalgaon)", value: 1950, unit: "₹/qtl" },
        { id: "m8", label: "Banana (Jalgaon)", value: 1400, unit: "₹/qtl" },
      ],
    },
    cropDistributionPie: {
      title: "Chart 2. Crop Distribution in Active Marketplace (n = 15 Lots)",
      unit: "lots",
      source: "Supabase marketplace_products (status='active', seeded sample)",
      data: [
        { id: "cp-1", label: "Onion", value: 3, unit: "lots", note: "20.0%" },
        { id: "cp-2", label: "Tomato", value: 3, unit: "lots", note: "20.0%" },
        { id: "cp-3", label: "Cotton", value: 2, unit: "lots", note: "13.3%" },
        { id: "cp-4", label: "Wheat", value: 2, unit: "lots", note: "13.3%" },
        { id: "cp-5", label: "Banana", value: 1, unit: "lot", note: "6.7%" },
        { id: "cp-6", label: "Potato", value: 1, unit: "lot", note: "6.7%" },
        { id: "cp-7", label: "Soybean", value: 1, unit: "lot", note: "6.7%" },
        { id: "cp-8", label: "Tur Dal", value: 1, unit: "lot", note: "6.7%" },
        { id: "cp-9", label: "Turmeric", value: 1, unit: "lot", note: "6.7%" },
      ],
    },
    districtHorizontalBar: {
      title: "Chart 3. District-Wise Seeded Active Listings (11 Districts)",
      xAxisLabel: "Active Listings (Count)",
      yAxisLabel: "District",
      unit: "lots",
      source: "Supabase marketplace_products (status='active', n=15)",
      data: [
        { id: "d-1", label: "Pune (MH)", value: 3, unit: "lots" },
        { id: "d-2", label: "Latur (MH)", value: 2, unit: "lots" },
        { id: "d-3", label: "Nashik (MH)", value: 2, unit: "lots" },
        { id: "d-4", label: "Mumbai (MH)", value: 1, unit: "lot" },
        { id: "d-5", label: "Nagpur (MH)", value: 1, unit: "lot" },
        { id: "d-6", label: "Amravati (MH)", value: 1, unit: "lot" },
        { id: "d-7", label: "Jalgaon (MH)", value: 1, unit: "lot" },
        { id: "d-8", label: "Indore & Sehore (MP)", value: 2, unit: "lots" },
        { id: "d-9", label: "Satara & Sangli (MH)", value: 2, unit: "lots" },
      ],
    },
    featureProgress: {
      title: "Chart 4. Feature Audit Status Breakdown (11 Audited Modules)",
      unit: "modules",
      source: "Source code & Vercel live audit of KisanMarket-AI",
      data: [
        { id: "fp-1", label: "Implemented", value: 8, unit: "modules" },
        { id: "fp-2", label: "Partial / Fallback", value: 2, unit: "modules" },
        { id: "fp-3", label: "Planned (SUS)", value: 1, unit: "study" },
      ],
    },
  },
  uploadedFigures: [],
};
