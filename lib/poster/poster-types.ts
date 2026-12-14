export type PosterColumn = 1 | 2 | 3;

export type FeatureStatusLabel =
  | "Implemented"
  | "Partially Implemented"
  | "Unverified"
  | "Planned";

export interface PosterChartDatum {
  id: string;
  label: string;
  value: number;
  unit: string;
  note?: string;
}

export interface PosterTableRow {
  id: string;
  cells: string[];
}

export interface PosterTableData {
  title: string;
  headers: string[];
  rows: PosterTableRow[];
}

export interface PosterThemePalette {
  id: "shodhvedh_academic" | "emerald_print" | "sage_contrast";
  name: string;
  primary: string;      // Dark agricultural green
  lightGreen: string;   // Subtle academic panel tint
  surface: string;      // Crisp white card surface
  background: string;   // Poster sheet background
  accent: string;       // Limited orange highlight
  text: string;         // Dark charcoal ink
  mutedText: string;
  border: string;
  chartColors: {
    barPrimary: string;
    barSecondary: string;
    highlightOrange: string;
    pieColors: string[];
  };
}

export type PosterFontScale = "compact" | "standard" | "large";

export type PosterVisualKey =
  | "dataset_infographic"
  | "problem_solution_table"
  | "frontend_stack_journey"
  | "farmer_benefits_journey"
  | "developer_learning_infographic"
  | "system_architecture_diagram"
  | "backend_architecture_table"
  | "feature_matrix_progress"
  | "mandi_bar_chart"
  | "crop_pie_chart"
  | "district_hbar_chart"
  | "dataset_summary_table"
  | "evaluation_table"
  | "limitations_future_table";

export interface PosterSection {
  id: string;
  code: string; // e.g., "A", "B", ... "M"
  title: string;
  column: PosterColumn;
  order: number;
  visible: boolean;
  optional: boolean;
  summary: string;
  bullets: string[];
  visualKey?: PosterVisualKey;
}

export interface PosterUploadedFigure {
  id: string;
  caption: string;
  dataUrl: string;
  mimeType: "image/png" | "image/jpeg";
}

export interface PosterConfig {
  header: {
    projectTitle: string;
    subtitle: string;
    category: string;
    level: string;
    codeNumber: string;
    liveUrl: string;
  };
  palette: PosterThemePalette;
  fontScale: PosterFontScale;
  showCornerSafeZones: boolean;
  sections: PosterSection[];
  infographics: {
    datasetStats: { label: string; value: string; sub: string }[];
    farmerBenefits: { title: string; detail: string }[];
    farmerJourneySteps: string[];
    frontendJourneySteps: string[];
    developerOutcomes: { area: string; gain: string }[];
    architectureNodes: {
      client: string;
      frontend: string;
      api: string;
      auth: string;
      database: string;
      rls: string;
      fastapi: string;
      gemini: string;
    };
    backendRequestFlow: string[];
    references: string[];
  };
  tables: {
    problemComparison: PosterTableData;
    frontendTech: PosterTableData;
    backendTech: PosterTableData;
    featureMatrix: PosterTableData;
    datasetSources: PosterTableData;
    evaluationResults: PosterTableData;
    limitationsFuture: PosterTableData;
  };
  charts: {
    mandiPriceBar: {
      title: string;
      xAxisLabel: string;
      yAxisLabel: string;
      unit: string;
      source: string;
      data: PosterChartDatum[];
    };
    cropDistributionPie: {
      title: string;
      unit: string;
      source: string;
      data: PosterChartDatum[];
    };
    districtHorizontalBar: {
      title: string;
      xAxisLabel: string;
      yAxisLabel: string;
      unit: string;
      source: string;
      data: PosterChartDatum[];
    };
    featureProgress: {
      title: string;
      unit: string;
      source: string;
      data: PosterChartDatum[];
    };
  };
  uploadedFigures: PosterUploadedFigure[];
}
