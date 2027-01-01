export type SeasonMode = 'winter' | 'summer';
export type SummerSink = 'outdoor' | 'pool';
export type DatasetKey = 'winter' | 'summer' | 'summer_pool';
export type FlowPathFilter = 'all' | 'heatpump' | 'radiator' | 'exhaust';
export type AppTab = 'calculator' | 'briefing';
export type CalculatorSubTab = 'overview' | 'lifecycle' | 'sizing' | 'compare';
export type InsulationTier = 'leaky' | 'standard' | 'tight';
export type BriefingAddonId = 'dhw' | 'pool' | 'dryer';
export type ClimateZoneId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type PaybackBaselineId = 'furnace' | 'heatpump';

export interface HvacSystemBase {
  id: string;
  name: string;
  subtitle: string;
  source: string;
  efficiency: string;
  /** Gas-scaled component ($/therm at baseline gasRate = 1.88) */
  gasCostPerTherm: number;
  /** Electricity-scaled component ($/therm at baseline electricRate = 0.224/kWh) */
  elecCostPerTherm: number;
  verdictLabel: string;
  barClass: string;
  highlight: boolean;
  tradeoff: string;
}

export interface ComputedHvacSystem {
  id: string;
  name: string;
  subtitle: string;
  source: string;
  efficiency: string;
  costPerTherm: number;
  seasonTotal: number;
  isCredit: boolean;
  verdictLabel: string;
  barClass: string;
  highlight: boolean;
  tradeoff: string;
  /** Lifecycle pairing metrics (annualized year-round equivalent for this tier) */
  upfrontCost: number;
  annualMaintenance: number;
  tenYearTotal: number;
  /** Seasonal cost difference compared to Gas-Engine CHP (sys.seasonTotal - chp.seasonTotal) */
  costDeltaVsChp: number;
}

export interface WalkthroughStep {
  num: number;
  accentClass: string;
  numBgClass: string;
  title: string;
  desc: string;
}

export interface EngineeringPoint {
  lead: string;
  body: string;
}

export interface PathControlLabels {
  heatpump: string;
  radiator: string;
  exhaust: string;
}

export interface SeasonDataset {
  key: DatasetKey;
  defaultTherms: number;
  seasonName: string;
  loadLabel: string;
  heroKicker: string;
  heroTitle: string;
  heroBody: string;
  heroHighlightPhrase: string;
  savingsEyebrow: string;
  savingsPrimaryRef: string;
  schematicEyebrow: string;
  schematicTitle: string;
  schematicDesc: string;
  pathLabels: PathControlLabels;
  tableTitle: string;
  prosTitle: string;
  pros: EngineeringPoint[];
  consTitle: string;
  cons: EngineeringPoint[];
  systems: HvacSystemBase[];
  walkthrough: WalkthroughStep[];
}

export interface HeroSavingsSummary {
  headlineValue: string;
  accentClass: string;
  primaryRef: string;
  secondaryDetail: string;
  dryerSavingsTotal: number;
}

export interface BriefingAddon {
  id: BriefingAddonId;
  index: string;
  name: string;
  seasonScope: string;
  enabled: boolean;
  efficiencyBoostPct: number;
  creditLabel: string;
  annualCreditValue: number;
  capitalCostIncrement: number;
  tempTier: string;
  keyComponent: string;
  summary: string;
  efficiencyMechanism: string;
  safeguardNote: string;
  accentTextClass: string;
  activeBorderClass: string;
  activeButtonClass: string;
}

export interface EfficiencyStageRow {
  id: string;
  label: string;
  detail: string;
  usefulUnits: number;
  combinedEfficiency: string;
  wasteRejected: string;
  summerNetPerTherm: number;
  isActiveConfig: boolean;
}

export interface BriefingChecklistGroup {
  title: string;
  points: EngineeringPoint[];
}

export interface ClimateZoneInfo {
  id: ClimateZoneId;
  name: string;
  shortLabel: string;
  hdd65: number;
  cdd50: number;
  moistureNote: string;
  cities: string;
  defaultWinterTherms: number;
  defaultSummerTherms: number;
  summary: string;
  /** Light/dark fill tokens applied via CSS class .iecc-zone-{id} */
  swatchHexLight: string;
  swatchHexDark: string;
}

export interface RatePreset {
  id: string;
  name: string;
  states: string;
  gasRate: number;
  electricRate: number;
  gridCo2KgPerKwh: number;
  note: string;
}

export interface InsulationProfile {
  id: InsulationTier;
  label: string;
  shortLabel: string;
  loadMultiplier: number;
  description: string;
}

export type LifecycleSystemKey = 'chp' | 'furnace' | 'heatpump' | 'baseboard';

export interface LifecycleProfile {
  key: LifecycleSystemKey;
  label: string;
  shortLabel: string;
  upfrontCost: number;
  annualMaintenance: number;
  note: string;
  strokeLight: string;
  strokeDark: string;
  dotClass: string;
}

export interface LifecycleOverride {
  upfrontCost: number;
  annualMaintenance: number;
}

export interface TenYearPoint {
  year: number;
  cumulative: number;
  fuelTotal: number;
  maintenanceTotal: number;
}

export interface TenYearSeries {
  key: LifecycleSystemKey;
  label: string;
  shortLabel: string;
  upfrontCost: number;
  annualFuel: number;
  annualMaintenance: number;
  annualOperating: number;
  tenYearTotal: number;
  strokeLight: string;
  strokeDark: string;
  dotClass: string;
  points: TenYearPoint[];
}

export interface CrossoverMarker {
  baselineKey: LifecycleSystemKey;
  baselineLabel: string;
  yearExact: number | null;
  costAtCrossover: number | null;
  label: string;
}

export interface PaybackSummary {
  baselineKey: LifecycleSystemKey;
  baselineLabel: string;
  upfrontPremium: number;
  annualOperatingSavings: number;
  yearsExact: number | null;
  displayLabel: string;
  tenYearAdvantage: number;
  verdictNote: string;
}

export type EnginePresetMode = 'efficiency' | 'balanced' | 'longevity';

export interface EngineBenchmark {
  id: string;
  label: string;
  shortLabel: string;
  displacementL: number;
  typicalUse: string;
  architecture: string;
  verdictHint: string;
}

export interface EnginePoint {
  displacementL: number;
  displacementCuIn: number;
  classLabel: string;
  ratedKw: number;
  ratedHp: number;
  operatingRpm: number;
  loadPct: number;
  electricBackupPct: number;
  brakeEffPct: number;
  combinedEffPct: number;
  effectiveLifeHours: number;
  annualRunHours: number;
  serviceYears: number;
  engineCapex: number;
  annualOverhaulReserve: number;
  annualServiceCost: number;
  efficiencyScore: number;
  longevityScore: number;
  compositeScore: number;
  statusLabel: string;
  statusTone: 'optimal' | 'good' | 'undersized' | 'oversized';
}

export interface EngineBenchmarkEvaluated extends EngineBenchmark {
  point: EnginePoint;
  isNearestOptimum: boolean;
}

export interface EngineOptimizationResult {
  points: EnginePoint[];
  optimum: EnginePoint;
  peakEfficiency: EnginePoint;
  peakLongevity: EnginePoint;
  benchmarks: EngineBenchmarkEvaluated[];
  homePeakKw: number;
  annualHeatEqHours: number;
  hasBufferSink: boolean;
  recommendationHeadline: string;
  recommendationReason: string;
}

export interface SyncedEngineEconomics {
  displacementL: number;
  baseUpfrontCost: number;
  annualMaintenance: number;
  fuelMultiplier: number;
  effectiveEffPct: number;
}

export interface SystemEmissionsRow {
  key: LifecycleSystemKey;
  label: string;
  shortLabel: string;
  annualGasTherms: number;
  annualElecKwh: number;
  directCo2Tons: number;
  methaneCo2eTons: number;
  electricCo2Tons: number;
  totalAnnualTons: number;
  tenYearTons: number;
  barClass: string;
  highlight: boolean;
}

export interface ScenarioRestoreState {
  zoneId: ClimateZoneId;
  season: SeasonMode;
  summerSink: SummerSink;
  dhwAddonEnabled: boolean;
  dryerLoopEnabled: boolean;
  homeSqFt: number;
  insulationTier: InsulationTier;
  therms: number;
  loadIsCustom: boolean;
  activePresetId: string;
  gasRate: number;
  electricRate: number;
  touEnabled: boolean;
  touPeakMultiplier: number;
  taxCredit25cEnabled: boolean;
  includeMethaneLeakage: boolean;
  syncEngineSizeToCosts: boolean;
  engineFollowOptimum: boolean;
  customEngineLiters: number;
  engineLongevityWeight: number;
  paybackBaselineId: PaybackBaselineId;
}

export interface SavedScenarioSnapshot {
  slot: 'A' | 'B';
  savedAtLabel: string;
  title: string;
  zoneShortLabel: string;
  zoneName: string;
  homeSqFt: number;
  insulationLabel: string;
  seasonLabel: string;
  therms: number;
  ratePresetName: string;
  gasRate: number;
  electricRate: number;
  touEnabled: boolean;
  touPeakMultiplier: number;
  taxCredit25cEnabled: boolean;
  addonSummary: string;
  engineLiters: number;
  engineClass: string;
  chpUpfrontCost: number;
  chpAnnualMaint: number;
  chpSeasonCost: number;
  chpAnnualFuel: number;
  furnaceAnnualFuel: number;
  heatpumpAnnualFuel: number;
  paybackDisplay: string;
  chpTenYearTotal: number;
  furnaceTenYearTotal: number;
  heatpumpTenYearTotal: number;
  chpAnnualTonsCo2: number;
  heatpumpAnnualTonsCo2: number;
  restore: ScenarioRestoreState;
}


