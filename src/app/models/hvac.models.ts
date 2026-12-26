export type SeasonMode = 'winter' | 'summer';
export type SummerSink = 'outdoor' | 'pool';
export type DatasetKey = 'winter' | 'summer' | 'summer_pool';
export type FlowPathFilter = 'all' | 'heatpump' | 'radiator' | 'exhaust';
export type AppTab = 'calculator' | 'briefing';
export type BriefingAddonId = 'dhw' | 'pool' | 'dryer';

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
