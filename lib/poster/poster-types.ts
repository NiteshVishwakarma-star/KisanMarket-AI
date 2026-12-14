export type PosterColumn = 1 | 2 | 3;

export type FeatureImplementationStatus = "verified" | "env_dependent" | "planned";

export interface PosterChartDatum {
  id: string;
  label: string;
  value: number;
  unit: string;
  secondaryValue?: number;
  note?: string;
}

export interface PosterDiagramLabels {
  systemArchTitle: string;
  systemArchNodes: {
    client: string;
    frontend: string;
    api: string;
    supabase: string;
    fastapi: string;
    aiLayer: string;
  };
  workflowTitle: string;
  workflowSteps: string[];
  dsrTitle: string;
  dsrStages: string[];
  marketplaceFlowTitle: string;
  marketplaceFlowSteps: string[];
  mandiFlowTitle: string;
  mandiFlowSteps: string[];
  aiFlowTitle: string;
  aiFlowSteps: string[];
  dbPrivacyTitle: string;
  dbPrivacyTables: string[];
  roadmapTitle: string;
  roadmapPhases: string[];
}

export interface PosterSection {
  id: string;
  number: string;
  title: string;
  column: PosterColumn;
  order: number;
  visible: boolean;
  optional: boolean;
  summary: string;
  bullets: string[];
  technicalDetail?: string;
  diagramKey?:
    | "system_arch"
    | "farmer_buyer_workflow"
    | "dsr_methodology"
    | "marketplace_data_flow"
    | "mandi_discovery_flow"
    | "ai_advisory_flow"
    | "db_privacy_arch"
    | "dataset_composition"
    | "evaluation_performance"
    | "future_roadmap";
}

export interface PosterUploadedFigure {
  id: string;
  caption: string;
  dataUrl: string;
  mimeType: "image/png" | "image/jpeg";
}

export interface PosterThemePalette {
  id: "forest_ivory" | "botanical_sage" | "heritage_slate";
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
}

export type PosterFontScale = "compact" | "standard" | "large";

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
  showInteractiveHints: boolean;
  sections: PosterSection[];
  diagrams: PosterDiagramLabels;
  datasetChart: {
    title: string;
    yAxisLabel: string;
    xAxisLabel: string;
    unit: string;
    source: string;
    data: PosterChartDatum[];
  };
  mandiBenchmarkChart: {
    title: string;
    yAxisLabel: string;
    xAxisLabel: string;
    unit: string;
    source: string;
    data: PosterChartDatum[];
  };
  evaluationChart: {
    title: string;
    yAxisLabel: string;
    xAxisLabel: string;
    unit: string;
    targetThresholdMs: number;
    source: string;
    data: PosterChartDatum[];
  };
  featureInventory: {
    name: string;
    module: string;
    status: FeatureImplementationStatus;
    evidence: string;
  }[];
  uploadedFigures: PosterUploadedFigure[];
}
