export type DifficultyLevel = 'low' | 'medium' | 'high';
export type QualityLevel = 'high' | 'medium' | 'low';

export type BrewPhase = 'idle' | 'bloom' | 'pouring' | 'drawdown' | 'completed';

export type RoastLevel = 'light' | 'medium-light' | 'medium' | 'dark';

export interface BaseFlavor {
  acidity: number;
  sweetness: number;
  bitterness: number;
  body: number;
  clarity: number;
}

export interface BeanProfile {
  id: string;
  name: string;
  englishName: string;
  origin: string;
  process: string;
  roast: RoastLevel;
  roastLabel: string;
  /** 0 = very light, 1 = very dark */
  roastIndex: number;
  /** Relative bean density (affects heat capacity & extraction rate) */
  density: number;
  /** Extraction rate multiplier */
  solubility: number;
  /** Max theoretical extractable solids (0.28 - 0.33) */
  maxExtractable: number;
  /** Freshness / CO2 content (0.4 - 1.0) */
  co2Factor: number;
  baseFlavor: BaseFlavor;
  tastingNotes: string[];
  recommendedTempC: number;
  recommendedGrindMicrons: number;
  accentColor: string;
  description: string;
}

export interface RecipeStep {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  targetWaterG: number;
  pourStyle: 'center' | 'spiral' | 'pulse' | 'wait';
  tip: string;
}

export interface BrewRecipe {
  id: string;
  name: string;
  author: string;
  description: string;
  doseG: number;
  targetWaterG: number;
  waterTempC: number;
  grindMicrons: number;
  targetTimeSec: number;
  steps: RecipeStep[];
}

export interface BrewConfig {
  beanId: string;
  recipeId: string;
  doseG: number;
  targetWaterG: number;
  waterTempC: number;
  grindMicrons: number;
}

export interface PourInput {
  isPouring: boolean;
  /** Normalized -1..1 across top of dripper */
  x: number;
  /** Normalized -1..1 across top of dripper */
  y: number;
  /** Target pour flow rate in g/s (2 - 12) */
  flowRateGs: number;
  /** Normalized pointer movement speed (0..1) causing agitation */
  agitationSpeed: number;
}

export interface BedCell {
  /** Lateral column from left wall (0) to right wall (gridCols-1); legacy saves use radial rings */
  r: number;
  /** 0 = top surface, gridRows-1 = cone tip */
  d: number;
  /** 0..1 water saturation */
  moisture: number;
  /** Cell temperature in Celsius */
  tempC: number;
  /** Local extraction yield fraction 0..maxExtractable */
  extraction: number;
  /** Local CO2 remaining 0..1 */
  co2: number;
  /** Instantaneous local water percolation intensity 0..1 */
  flow: number;
}

export interface TimeSeriesPoint {
  timeSec: number;
  waterPouredG: number;
  beverageWeightG: number;
  pourRateGs: number;
  drawdownRateGs: number;
  slurryHeightMm: number;
  bedAvgTempC: number;
  tdsPct: number;
  extractionYieldPct: number;
}

export interface FlavorProfile {
  acidity: number;
  sweetness: number;
  bitterness: number;
  body: number;
  clarity: number;
  balance: number;
  notes: string[];
  descriptor: string;
}

export type ScaZone =
  | 'ideal'
  | 'under-weak'
  | 'under-ideal'
  | 'under-strong'
  | 'ideal-weak'
  | 'ideal-strong'
  | 'over-weak'
  | 'over-ideal'
  | 'over-strong';

export interface BrewScore {
  bedFlatnessPct: number;
  overallScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  scaZone: ScaZone;
  scaZoneLabel: string;
  uniformityPct: number;
  bypassPct: number;
  bloomQualityPct: number;
  feedback: string[];
}

export interface SimulationSnapshot {
  bedProfileMm: number[];
  wallGroundsLeftMm: number;
  wallGroundsRightMm: number;
  swirlCount: number;
  swirlCooldownSec: number;
  swirlAnimPhase: number;
  timeSec: number;
  phase: BrewPhase;
  isPouring: boolean;
  pourX: number;
  pourY: number;
  pourRadius: number;
  pourRateGs: number;
  agitationLevel: number;
  waterPouredG: number;
  slurryWaterG: number;
  retainedWaterG: number;
  beverageWeightG: number;
  bypassWaterG: number;
  drawdownRateGs: number;
  slurryHeightMm: number;
  maxSlurryHeightMm: number;
  bedHeightMm: number;
  tdsPct: number;
  extractionYieldPct: number;
  bedAvgTempC: number;
  co2RemainingPct: number;
  bloomDurationSec: number;
  bloomWaterG: number;
  gridRows: number;
  gridCols: number;
  cells: BedCell[];
  history: TimeSeriesPoint[];
  flavor: FlavorProfile;
  score: BrewScore;
  pourTrail: Array<{ x: number; y: number; age: number }>;
}

export interface SavedBrewRecord {
  bedFlatnessPct?: number;
  bedProfileMm?: number[];
  id: string;
  createdAt: number;
  label: string;
  config: BrewConfig;
  beanName: string;
  recipeName: string;
  timeSec: number;
  waterPouredG: number;
  beverageWeightG: number;
  tdsPct: number;
  extractionYieldPct: number;
  overallScore: number;
  grade: BrewScore['grade'];
  scaZone: ScaZone;
  scaZoneLabel: string;
  uniformityPct: number;
  bypassPct: number;
  bloomQualityPct: number;
  flavor: FlavorProfile;
  history: TimeSeriesPoint[];
  finalCells: BedCell[];
  gridRows: number;
  gridCols: number;
}
