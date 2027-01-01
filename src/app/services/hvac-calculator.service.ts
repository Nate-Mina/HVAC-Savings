import { Injectable, computed, effect, signal } from '@angular/core';
import {
  ADDON_CAPITAL_COSTS,
  BASE_HOME_SQ_FT,
  DEFAULT_GRID_CO2_KG_PER_KWH,
  DEFAULT_LIFECYCLE_PROFILES,
  EIA_RATE_PRESETS,
  EPA_GAS_KG_CO2_PER_THERM,
  IECC_CLIMATE_ZONES,
  IECC_ZONE_MAP,
  INSULATION_ORDER,
  INSULATION_PROFILES,
  LIFECYCLE_ORDER,
  METHANE_UPSTREAM_KG_CO2E_PER_THERM,
  TAX_CREDIT_25C_HEAT_PUMP,
} from '../data/climate-and-rates.data';
import {
  ENGINE_MAX_LITERS,
  ENGINE_MIN_LITERS,
  computeSyncedChpEconomics,
  runEngineOptimization,
} from '../data/engine-sizing.data';
import {
  AppTab,
  BriefingAddon,
  BriefingAddonId,
  BriefingChecklistGroup,
  CalculatorSubTab,
  ClimateZoneId,
  ClimateZoneInfo,
  ComputedHvacSystem,
  CrossoverMarker,
  DatasetKey,
  EfficiencyStageRow,
  EngineOptimizationResult,
  EnginePoint,
  EnginePresetMode,
  EngineeringPoint,
  FlowPathFilter,
  HeroSavingsSummary,
  InsulationTier,
  LifecycleOverride,
  LifecycleSystemKey,
  PaybackBaselineId,
  PaybackSummary,
  RatePreset,
  SavedScenarioSnapshot,
  ScenarioRestoreState,
  SeasonDataset,
  SeasonMode,
  SummerSink,
  SyncedEngineEconomics,
  SystemEmissionsRow,
  TenYearPoint,
  TenYearSeries,
  WalkthroughStep,
} from '../models/hvac.models';

export const BASE_GAS_RATE = 1.88;
export const BASE_ELECTRIC_RATE = 0.224;

const SYSTEM_TO_LIFECYCLE_KEY: Record<string, LifecycleSystemKey> = {
  'custom-chp': 'chp',
  'custom-chp-cool': 'chp',
  'custom-chp-pool': 'chp',
  'gas-furnace': 'furnace',
  'std-elec-ac': 'furnace',
  'std-elec-ac-pool': 'furnace',
  'electric-hp': 'heatpump',
  'high-eff-elec-ac': 'heatpump',
  'high-eff-elec-ac-pool': 'heatpump',
  'electric-baseboard': 'baseboard',
  'window-ac': 'baseboard',
  'elec-ac-elec-pool': 'baseboard',
};

const SEASONAL_DATA: Record<DatasetKey, SeasonDataset> = {
  winter: {
    key: 'winter',
    defaultTherms: 600,
    seasonName: 'Winter',
    loadLabel: 'Winter Load',
    heroKicker: 'Combined Heat & Power (CHP) + Heat Pump',
    heroTitle: 'Why Capturing Waste Heat Changes the Math',
    heroBody:
      'Standard engines lose 70–80% of fuel energy as waste heat. By routing exhaust and cooling heat directly into your home while using mechanical shaft work to drive a heat pump, the system achieves over ',
    heroHighlightPhrase: '140%+ effective thermal efficiency',
    savingsEyebrow: 'Estimated Winter Savings',
    savingsPrimaryRef: 'vs. Gas Furnace',
    schematicEyebrow: 'System Architecture — Winter Heating Mode',
    schematicTitle: 'How the Gas-Engine Heat Pump & Total Heat Recapture Works',
    schematicDesc:
      'Visualizing the 3 heat pathways: ambient heat pumping, engine block radiator recovery, and corrugated exhaust heat exchange.',
    pathLabels: {
      heatpump: '1. Heat Pump Loop',
      radiator: '2. Engine Radiator',
      exhaust: '3. Corrugated Exhaust',
    },
    tableTitle: 'Full Heating Cost & Efficiency Breakdown',
    prosTitle: 'Why It Wins on Winter Fuel Physics',
    pros: [
      {
        lead: 'Zero Wasted Combustion Heat',
        body: "Instead of venting hot exhaust outside, heat exchangers recover ~90% of the engine's thermal losses directly into your living space.",
      },
      {
        lead: 'Free Ambient Heat & Blower Power',
        body: 'The 25–30% mechanical shaft power drives both the refrigerant compressor and the house air blower fan, eliminating grid electricity costs.',
      },
      {
        lead: 'Bypasses Grid Losses',
        body: 'Avoids the 50–60% thermal losses at distant power plants and electricity transmission fees.',
      },
    ],
    consTitle: "Why It Isn't In Every Home",
    cons: [
      {
        lead: 'Mechanical Maintenance',
        body: 'Small internal combustion engines require oil changes, spark plugs, belts, and rebuilds every few thousand operating hours.',
      },
      {
        lead: 'Noise & Vibration',
        body: 'Isolating engine vibration and acoustic rumble inside a residential utility room adds substantial engineering cost.',
      },
      {
        lead: 'Exhaust & CO Safety',
        body: 'Indoor exhaust heat recovery requires fail-safe sealed heat exchangers and sensors to eliminate carbon monoxide risks.',
      },
    ],
    systems: [
      {
        id: 'custom-chp',
        name: 'Gas-Engine Heat Pump + Blower',
        subtitle: 'Custom CHP + Shaft-Driven Fan',
        source: 'Natural Gas Only',
        efficiency: '~150% (Zero Grid Power)',
        gasCostPerTherm: 1.34,
        elecCostPerTherm: -0.06,
        verdictLabel: 'Lowest Fuel Cost',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        tradeoff: 'Eliminates blower electric bill (~$0.06/thm saved); high mechanical complexity',
      },
      {
        id: 'gas-furnace',
        name: 'Standard Gas Furnace',
        subtitle: 'High-Efficiency Condensing',
        source: 'Natural Gas',
        efficiency: '95% AFUE',
        gasCostPerTherm: 1187 / 600,
        elecCostPerTherm: 0,
        verdictLabel: 'Most Common',
        barClass: 'bg-sky-600 dark:bg-sky-500',
        highlight: false,
        tradeoff: 'Reliable & proven, but capped under 100% thermal efficiency',
      },
      {
        id: 'electric-hp',
        name: 'Electric Heat Pump',
        subtitle: 'Air-Source Cold Climate',
        source: 'Electricity',
        efficiency: '250% (COP 2.5)',
        gasCostPerTherm: 0,
        elecCostPerTherm: 1576 / 600,
        verdictLabel: 'Clean & Simple',
        barClass: 'bg-indigo-600 dark:bg-indigo-400',
        highlight: false,
        tradeoff: 'Zero local emissions & low maintenance; higher electric rate',
      },
      {
        id: 'electric-baseboard',
        name: 'Electric Baseboard',
        subtitle: 'Direct Resistance Heating',
        source: 'Electricity',
        efficiency: '100% (COP 1.0)',
        gasCostPerTherm: 0,
        elecCostPerTherm: 3939 / 600,
        verdictLabel: 'Highest Cost',
        barClass: 'bg-rose-600 dark:bg-rose-500',
        highlight: false,
        tradeoff: 'Inexpensive to install, very costly to operate',
      },
    ],
    walkthrough: [
      {
        num: 1,
        accentClass: 'text-sky-700 dark:text-sky-400',
        numBgClass: 'bg-sky-600/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        title: 'Shaft-Driven Heat Pump & Blower',
        desc: "The engine's crankshaft drives both the refrigerant compressor (~75 units of ambient heat) and the main house air blower fan directly via belt and pulley, cutting grid electric draw to zero.",
      },
      {
        num: 2,
        accentClass: 'text-orange-700 dark:text-orange-400',
        numBgClass: 'bg-orange-600/12 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
        title: 'Engine Coolant Radiator',
        desc: 'Instead of dumping engine coolant heat outdoors like a car radiator, an indoor air handler blows house air directly across the radiator fins to capture ~40 units of block heat.',
      },
      {
        num: 3,
        accentClass: 'text-rose-700 dark:text-rose-400',
        numBgClass: 'bg-rose-600/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        title: 'Corrugated Exhaust Exchanger',
        desc: 'Hot exhaust gases pass through a sealed, corrugated metal duct with high surface area. A secondary blower strips ~30 units of heat off the ridges before venting cool exhaust outside.',
      },
    ],
  },
  summer: {
    key: 'summer',
    defaultTherms: 250,
    seasonName: 'Summer',
    loadLabel: 'Cooling Load',
    heroKicker: 'Reversed AC + Domestic Hot Water Recovery',
    heroTitle: 'Summer Cooling + Free Hot Water Tank Pre-Heating',
    heroBody:
      'Instead of wasting engine heat outdoors in summer, a liquid heat exchanger coil dumps radiator and exhaust heat into your domestic hot water tank. You get essentially ',
    heroHighlightPhrase: 'nearly all summer hot showers & dishwashing covered by one gas bill',
    savingsEyebrow: 'Summer Fuel Savings (AC + DHW)',
    savingsPrimaryRef: 'vs. Standard Electric AC + Gas Water Heater',
    schematicEyebrow: 'System Architecture — Summer Cooling + Hot Water Recovery',
    schematicTitle: 'How Reversed Cooling & Hot Water Tank Heat Dumping Works',
    schematicDesc:
      'Visualizing indoor air conditioning alongside engine radiator and exhaust heat recovery into your domestic hot water tank.',
    pathLabels: {
      heatpump: '1. AC Condenser Loop',
      radiator: '2. Coolant → DHW',
      exhaust: '3. Exhaust Jacket',
    },
    tableTitle: 'Full Summer Cooling + Hot Water Actual Cost Breakdown',
    prosTitle: 'Why Water Heating Recovery Changes Summer Math',
    pros: [
      {
        lead: 'One Gas Bill Covers Two Jobs',
        body: 'You still pay actual gas to run the AC (~$1.72/therm net of blower savings), while engine heat also makes ~0.65 therms of usable hot water—avoiding a separate ~$1.16/therm gas water heater bill.',
      },
      {
        lead: 'Honest Apples-to-Apples Accounting',
        body: 'Rather than showing fake negative credits, each separate electric AC setup includes the separate water heater bill you would still pay to match the same household comfort.',
      },
      {
        lead: 'Year-Round Utilization',
        body: 'Unlike a standard AC or furnace that sits idle half the year, one engine handles heating, cooling, and hot water across all four seasons.',
      },
    ],
    consTitle: 'Engineering Trade-offs of Summer DHW Recovery',
    cons: [
      {
        lead: 'Thermal Storage Limit',
        body: 'Once a 50–80 gallon hot water tank reaches ~140°F, an automated bypass valve must still dump excess engine heat outside.',
      },
      {
        lead: 'Double-Wall Heat Exchanger Required',
        body: 'Plumbing codes require vented double-wall heat exchangers so engine coolant or exhaust gases can never contaminate potable tap water.',
      },
      {
        lead: 'Higher Upfront Plumbing Cost',
        body: 'Integrating a buffer tank, circulating pump, and three-way thermostatic bypass valves adds significant installation complexity.',
      },
    ],
    systems: [
      {
        id: 'custom-chp-cool',
        name: 'Gas-Engine AC + Blower + DHW',
        subtitle: 'Reversed HP + Shaft Fan + Water Tank',
        source: 'Natural Gas Only',
        efficiency: '175% Combined (Zero Grid)',
        gasCostPerTherm: 1.79,
        elecCostPerTherm: -0.07,
        verdictLabel: 'Lowest Fuel Bill',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        tradeoff: 'Actual gas burned covers cooling + DHW (no electric blower); needs outdoor dump past 140°F',
      },
      {
        id: 'high-eff-elec-ac',
        name: 'Variable-Speed Electric AC',
        subtitle: 'SEER2 20 AC (No DHW Recovery)',
        source: 'Electricity',
        efficiency: '420% AC (COP 4.2)',
        gasCostPerTherm: 0,
        elecCostPerTherm: 6.565 / 4.2,
        verdictLabel: 'Best Electric AC',
        barClass: 'bg-sky-600 dark:bg-sky-500',
        highlight: false,
        tradeoff: 'Quiet & low maintenance, but requires paying separately to heat water',
      },
      {
        id: 'std-elec-ac',
        name: 'Standard Central Electric AC',
        subtitle: 'SEER2 15 AC (No DHW Recovery)',
        source: 'Electricity',
        efficiency: '330% AC (COP 3.3)',
        gasCostPerTherm: 0,
        elecCostPerTherm: 6.565 / 3.3,
        verdictLabel: 'Most Common AC',
        barClass: 'bg-indigo-600 dark:bg-indigo-400',
        highlight: false,
        tradeoff: 'Standard baseline; rejects all condenser heat outdoors',
      },
      {
        id: 'window-ac',
        name: 'Older Window / Portable AC',
        subtitle: 'CEER 10 Unit (No DHW Recovery)',
        source: 'Electricity',
        efficiency: '240% AC (COP 2.4)',
        gasCostPerTherm: 0,
        elecCostPerTherm: 6.565 / 2.4,
        verdictLabel: 'Highest Cost',
        barClass: 'bg-rose-600 dark:bg-rose-500',
        highlight: false,
        tradeoff: 'Cheap upfront, noisy, and expensive per ton of cooling',
      },
    ],
    walkthrough: [
      {
        num: 1,
        accentClass: 'text-sky-700 dark:text-sky-400',
        numBgClass: 'bg-sky-600/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        title: 'Shaft-Driven AC & Air Blower',
        desc: 'The engine drives both the reversed AC compressor (~105 units heat removed) and the indoor air handler blower fan directly, saving an extra ~$0.07/therm in summer blower electricity.',
      },
      {
        num: 2,
        accentClass: 'text-orange-700 dark:text-orange-400',
        numBgClass: 'bg-orange-600/12 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
        title: 'Radiator → Hot Water Coil',
        desc: 'Instead of blowing engine coolant heat into house ducts or outside, a closed-loop double-wall exchanger transfers ~38 units of engine heat directly into your hot water tank.',
      },
      {
        num: 3,
        accentClass: 'text-rose-700 dark:text-rose-400',
        numBgClass: 'bg-rose-600/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        title: 'Exhaust Water Pre-Heater',
        desc: 'Exhaust gases pass through a water-jacketed heat exchanger to capture ~27 more units into the hot water tank before venting outside (with an outdoor dump if the tank hits 140°F).',
      },
    ],
  },
  summer_pool: {
    key: 'summer_pool',
    defaultTherms: 250,
    seasonName: 'Summer (Pool)',
    loadLabel: 'Cooling Load',
    heroKicker: 'Reversed AC + DHW + Swimming Pool Heat Dump',
    heroTitle: 'Cooling Your House Pays for Heating Your Swimming Pool',
    heroBody:
      'Instead of dumping AC condenser heat into hot outdoor air, a titanium pool heat exchanger routes all indoor heat—plus any hot water tank overflow—straight into your pool. Cooler water (78–84°F) boosts compressor efficiency, producing a ',
    heroHighlightPhrase: 'one gas bill covering AC, hot water, and pool heating together',
    savingsEyebrow: 'Total Summer Fuel Savings (AC + DHW + Pool)',
    savingsPrimaryRef: 'vs. Electric AC + Separate Gas Pool & Water Heaters',
    schematicEyebrow: 'System Architecture — Summer Cooling + Pool & DHW Dump',
    schematicTitle: 'How House AC Heat & Tank Overflow Heat Your Swimming Pool',
    schematicDesc:
      'Visualizing indoor AC heat rejected into a marine-grade titanium pool heat exchanger alongside domestic hot water tank recovery.',
    pathLabels: {
      heatpump: '1. Pool Condenser',
      radiator: '2. Coolant Diverter',
      exhaust: '3. Exhaust Jacket',
    },
    tableTitle: 'Full Summer Cooling + Hot Water + Pool Heating Actual Cost',
    prosTitle: 'Why a Swimming Pool is the Ultimate Summer Heat Sink',
    pros: [
      {
        lead: 'Massive Thermal Battery',
        body: 'A 15,000–25,000 gallon pool absorbs thousands of BTUs without overheating, eliminating the 140°F storage ceiling of a domestic water tank.',
      },
      {
        lead: 'Higher AC Efficiency (Lower Head Pressure)',
        body: 'Rejecting AC heat into 80°F pool water instead of 95°F summer air lowers refrigerant pressure, cutting engine fuel burn from ~$1.72 to ~$1.45/therm.',
      },
      {
        lead: 'Avoids Two Separate Appliance Bills',
        body: 'You still pay actual gas to run the engine (~$1.45/therm), not a literal cash credit from the utility—savings come from avoiding separate gas DHW (~$1.16/thm) and pool heater (~$1.24/thm) bills.',
      },
    ],
    consTitle: 'Engineering Trade-offs of Pool Condenser Integration',
    cons: [
      {
        lead: 'Titanium Heat Exchanger Required',
        body: 'Chlorinated or saltwater pool chemistry rapidly corrodes standard copper coils; marine-grade titanium exchangers are mandatory.',
      },
      {
        lead: 'Pool Pump Interlock & Bypass',
        body: 'The pool circulation pump must run whenever the AC runs, and an automated bypass valve is needed if the pool exceeds ~86°F in peak summer.',
      },
      {
        lead: 'Seasonal Pool Cover Needed',
        body: 'Using a solar pool cover overnight prevents evaporative heat loss so daytime waste heat stays stored in the water.',
      },
    ],
    systems: [
      {
        id: 'custom-chp-pool',
        name: 'Gas-Engine AC + Pool + DHW',
        subtitle: 'Pool Condenser + Water Tank + Blower',
        source: 'Natural Gas Only',
        efficiency: '295% Combined (1 Fuel Bill)',
        gasCostPerTherm: 1.52,
        elecCostPerTherm: -0.07,
        verdictLabel: 'Lowest Total Bill',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        tradeoff: 'Actual gas bill (~$1.45/thm) covers AC + DHW + pool; needs titanium coil & ~$650/yr maintenance',
      },
      {
        id: 'high-eff-elec-ac-pool',
        name: 'SEER2 20 AC + Gas Pool Heater',
        subtitle: 'Electric AC + Separate 84% Pool Heater',
        source: 'Elec + Gas',
        efficiency: 'AC 420% / Pool 84%',
        gasCostPerTherm: 1.24,
        elecCostPerTherm: 1.56,
        verdictLabel: 'Best Separate Setup',
        barClass: 'bg-cyan-600 dark:bg-cyan-500',
        highlight: false,
        tradeoff: 'Pays electric AC + separate gas pool heater (+ gas DHW when matched apples-to-apples)',
      },
      {
        id: 'std-elec-ac-pool',
        name: 'Standard AC + Gas Pool Heater',
        subtitle: 'SEER2 15 AC + Separate 84% Pool Heater',
        source: 'Elec + Gas',
        efficiency: 'AC 330% / Pool 84%',
        gasCostPerTherm: 1.24,
        elecCostPerTherm: 1.99,
        verdictLabel: 'Typical Pool Home',
        barClass: 'bg-indigo-600 dark:bg-indigo-400',
        highlight: false,
        tradeoff: 'Rejects house heat outside while paying separately for pool heat and hot water',
      },
      {
        id: 'elec-ac-elec-pool',
        name: 'Standard AC + Electric Pool Heater',
        subtitle: 'SEER2 15 AC + Electric Resistance Pool',
        source: 'Electricity',
        efficiency: 'AC 330% / Pool 100%',
        gasCostPerTherm: 0,
        elecCostPerTherm: 1.99 + 3.61,
        verdictLabel: 'Highest Cost',
        barClass: 'bg-rose-600 dark:bg-rose-500',
        highlight: false,
        tradeoff: 'Highest utility spend when heating a pool alongside summer AC and DHW',
      },
    ],
    walkthrough: [
      {
        num: 1,
        accentClass: 'text-cyan-700 dark:text-cyan-400',
        numBgClass: 'bg-cyan-600/12 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
        title: 'AC Condenser → Titanium Pool Coil',
        desc: 'Hot refrigerant from cooling your house passes through a marine-grade titanium heat exchanger, dumping ~125 units of heat directly into your swimming pool.',
      },
      {
        num: 2,
        accentClass: 'text-orange-700 dark:text-orange-400',
        numBgClass: 'bg-orange-600/12 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
        title: 'DHW Tank Priority + Pool Overflow',
        desc: 'Engine radiator (~38 units) and exhaust (~27 units) heat your domestic hot water tank first. Once the tank reaches 140°F, a 3-way valve diverts remaining heat into the pool.',
      },
      {
        num: 3,
        accentClass: 'text-emerald-700 dark:text-emerald-400',
        numBgClass: 'bg-emerald-600/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        title: 'One Gas Bill Instead of Three',
        desc: 'You still pay actual gas to run the engine (~$1.45/thm), not a cash refund—you save by eliminating ~$1.16/thm in separate hot water gas and ~$1.24/thm in separate pool heater gas.',
      },
    ],
  },
};

function createDefaultLifecycleOverrides(): Record<LifecycleSystemKey, LifecycleOverride> {
  return {
    chp: {
      upfrontCost: DEFAULT_LIFECYCLE_PROFILES.chp.upfrontCost,
      annualMaintenance: DEFAULT_LIFECYCLE_PROFILES.chp.annualMaintenance,
    },
    furnace: {
      upfrontCost: DEFAULT_LIFECYCLE_PROFILES.furnace.upfrontCost,
      annualMaintenance: DEFAULT_LIFECYCLE_PROFILES.furnace.annualMaintenance,
    },
    heatpump: {
      upfrontCost: DEFAULT_LIFECYCLE_PROFILES.heatpump.upfrontCost,
      annualMaintenance: DEFAULT_LIFECYCLE_PROFILES.heatpump.annualMaintenance,
    },
    baseboard: {
      upfrontCost: DEFAULT_LIFECYCLE_PROFILES.baseboard.upfrontCost,
      annualMaintenance: DEFAULT_LIFECYCLE_PROFILES.baseboard.annualMaintenance,
    },
  };
}

@Injectable({ providedIn: 'root' })
export class HvacCalculatorService {
  readonly climateZones: ClimateZoneInfo[] = IECC_CLIMATE_ZONES;
  readonly ratePresets: RatePreset[] = EIA_RATE_PRESETS;
  readonly lifecycleOrder: LifecycleSystemKey[] = LIFECYCLE_ORDER;
  readonly defaultLifecycleProfiles = DEFAULT_LIFECYCLE_PROFILES;

  readonly calculatorSubTab = signal<CalculatorSubTab>('overview');
  readonly season = signal<SeasonMode>('winter');
  readonly summerSink = signal<SummerSink>('outdoor');
  readonly dhwAddonEnabled = signal<boolean>(true);
  readonly dryerLoopEnabled = signal<boolean>(false);

  // Climate zone, home size & insulation envelope load coupling
  readonly selectedZoneId = signal<ClimateZoneId>(5);
  readonly homeSqFt = signal<number>(BASE_HOME_SQ_FT);
  readonly insulationTier = signal<InsulationTier>('standard');
  readonly loadIsCustom = signal<boolean>(false);
  readonly therms = signal<number>(600);

  readonly pathFilter = signal<FlowPathFilter>('all');

  // Regional utility rates, TOU pricing, 25C incentive & methane accounting
  readonly activePresetId = signal<string>('baseline');
  readonly gasRate = signal<number>(BASE_GAS_RATE);
  readonly electricRate = signal<number>(BASE_ELECTRIC_RATE);
  readonly touEnabled = signal<boolean>(false);
  readonly touPeakMultiplier = signal<number>(1.35);
  readonly taxCredit25cEnabled = signal<boolean>(false);
  readonly includeMethaneLeakage = signal<boolean>(true);

  // Lifecycle & 10-year cumulative cost state
  readonly lifecycleOverrides = signal<Record<LifecycleSystemKey, LifecycleOverride>>(
    createDefaultLifecycleOverrides()
  );
  readonly chpUpfrontManualOverride = signal<boolean>(false);
  readonly chpMaintManualOverride = signal<boolean>(false);
  readonly paybackBaselineId = signal<PaybackBaselineId>('furnace');
  readonly selectedChartYear = signal<number>(10);

  // Engine sizing & longevity optimization state
  readonly engineLongevityWeight = signal<number>(0.5);
  readonly engineIncludeCapexPenalty = signal<boolean>(true);
  readonly engineFollowOptimum = signal<boolean>(true);
  readonly customEngineLiters = signal<number>(1.35);
  readonly syncEngineSizeToCosts = signal<boolean>(true);

  // Side-by-side Scenario A vs B pins
  readonly scenarioA = signal<SavedScenarioSnapshot | null>(null);
  readonly scenarioB = signal<SavedScenarioSnapshot | null>(null);

  readonly isDark = signal<boolean>(this.readInitialTheme());
  readonly toastMessage = signal<string | null>(null);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const dark = this.isDark();
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', dark);
      }
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem('hvac-theme', dark ? 'dark' : 'light');
        } catch {
          // Ignore storage restrictions in sandboxed iframes
        }
      }
    });
  }

  private readInitialTheme(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const saved = localStorage.getItem('hvac-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // Ignore storage restrictions
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }

  readonly activeZone = computed<ClimateZoneInfo>(() => IECC_ZONE_MAP[this.selectedZoneId()]);

  readonly activeInsulation = computed(() => INSULATION_PROFILES[this.insulationTier()]);

  readonly homeLoadMultiplier = computed<number>(() => {
    const areaFactor = this.homeSqFt() / BASE_HOME_SQ_FT;
    return areaFactor * this.activeInsulation().loadMultiplier;
  });

  readonly scaledDefaultWinterTherms = computed<number>(() => {
    const raw = this.activeZone().defaultWinterTherms * this.homeLoadMultiplier();
    return Math.min(1800, Math.max(100, Math.round(raw / 50) * 50));
  });

  readonly scaledDefaultSummerTherms = computed<number>(() => {
    const raw = this.activeZone().defaultSummerTherms * this.homeLoadMultiplier();
    return Math.min(1800, Math.max(100, Math.round(raw / 50) * 50));
  });

  readonly activePreset = computed<RatePreset | null>(() => {
    const id = this.activePresetId();
    return this.ratePresets.find((p) => p.id === id) ?? null;
  });

  readonly gridCo2KgPerKwh = computed<number>(
    () => this.activePreset()?.gridCo2KgPerKwh ?? DEFAULT_GRID_CO2_KG_PER_KWH
  );

  readonly annualWinterTherms = computed<number>(() =>
    this.season() === 'winter' ? this.therms() : this.scaledDefaultWinterTherms()
  );

  readonly annualSummerTherms = computed<number>(() =>
    this.season() === 'summer' ? this.therms() : this.scaledDefaultSummerTherms()
  );

  readonly datasetKey = computed<DatasetKey>(() => {
    if (this.season() === 'winter') return 'winter';
    return this.summerSink() === 'pool' ? 'summer_pool' : 'summer';
  });

  readonly activeDataset = computed<SeasonDataset>(() => SEASONAL_DATA[this.datasetKey()]);

  readonly gasFactor = computed<number>(() => this.gasRate() / BASE_GAS_RATE);
  readonly elecFactor = computed<number>(() => this.electricRate() / BASE_ELECTRIC_RATE);

  /** Effective electricity rate factors when Time-of-Use peak pricing is enabled */
  readonly winterElecFactor = computed<number>(() => {
    const base = this.elecFactor();
    if (!this.touEnabled()) return base;
    return base * (1 + (this.touPeakMultiplier() - 1) * 0.55);
  });

  readonly summerElecFactor = computed<number>(() => {
    const base = this.elecFactor();
    if (!this.touEnabled()) return base;
    return base * (1 + (this.touPeakMultiplier() - 1) * 0.78);
  });

  readonly activeSeasonElecFactor = computed<number>(() =>
    this.season() === 'winter' ? this.winterElecFactor() : this.summerElecFactor()
  );

  readonly effectiveSummerElectricRate = computed<number>(
    () => BASE_ELECTRIC_RATE * this.summerElecFactor()
  );

  readonly hasCustomRates = computed<boolean>(
    () =>
      Math.abs(this.gasRate() - BASE_GAS_RATE) > 0.001 ||
      Math.abs(this.electricRate() - BASE_ELECTRIC_RATE) > 0.001 ||
      this.touEnabled()
  );

  readonly hasCustomLifecycle = computed<boolean>(() => {
    const ov = this.lifecycleOverrides();
    if (this.chpUpfrontManualOverride() || this.chpMaintManualOverride()) return true;
    return LIFECYCLE_ORDER.filter((k) => k !== 'chp').some((k) => {
      const def = DEFAULT_LIFECYCLE_PROFILES[k];
      return (
        Math.abs(ov[k].upfrontCost - def.upfrontCost) > 0 ||
        Math.abs(ov[k].annualMaintenance - def.annualMaintenance) > 0
      );
    });
  });

  readonly activeAddonCapitalCost = computed<number>(() => {
    let total = 0;
    if (this.dhwAddonEnabled()) total += ADDON_CAPITAL_COSTS.dhw;
    if (this.summerSink() === 'pool') total += ADDON_CAPITAL_COSTS.pool;
    if (this.dryerLoopEnabled()) total += ADDON_CAPITAL_COSTS.dryer;
    return total;
  });

  readonly dryerCreditPerTherm = computed<number>(() => {
    if (!this.dryerLoopEnabled()) return 0;
    const base = this.season() === 'winter' ? 0.25 : 0.42;
    return base * this.activeSeasonElecFactor();
  });

  readonly briefingCombinedEfficiency = computed<number>(() => {
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();
    let total = 150;
    if (dhw) total += 25;
    if (pool) total += 120;
    if (dryer) total += 18;
    return total;
  });

  readonly engineOptimization = computed<EngineOptimizationResult>(() => {
    const zone = this.activeZone();
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();

    const winterDesignKw = 3.2 + Math.min(4.8, (this.annualWinterTherms() / 600) * 1.6);
    const summerDesignKw = 3.0 + Math.min(3.8, (this.annualSummerTherms() / 250) * 1.1);
    const homePeakKw =
      Math.max(winterDesignKw, summerDesignKw) +
      (pool ? 0.65 : 0) +
      (dhw ? 0.25 : 0) +
      (dryer ? 0.20 : 0);

    const annualHeatEqHours = Math.min(
      4600,
      Math.max(1150, 850 + (zone.hdd65 * 0.16 + zone.cdd50 * 0.24) * Math.pow(this.homeLoadMultiplier(), 0.45))
    );

    const addOnBoostPct = Math.max(0, this.briefingCombinedEfficiency() - 150);
    const hasBufferSink = dhw || pool;

    return runEngineOptimization(
      { homePeakKw, annualHeatEqHours, addOnBoostPct, hasBufferSink },
      this.engineLongevityWeight(),
      this.engineIncludeCapexPenalty()
    );
  });

  readonly inspectedEngine = computed<EnginePoint>(() => {
    const opt = this.engineOptimization();
    if (this.engineFollowOptimum()) return opt.optimum;
    const targetL = this.customEngineLiters();
    let closest = opt.points[0];
    let bestDist = Infinity;
    for (const pt of opt.points) {
      const dist = Math.abs(Math.log(pt.displacementL) - Math.log(targetL));
      if (dist < bestDist) {
        bestDist = dist;
        closest = pt;
      }
    }
    return closest;
  });

  readonly syncedEngineEconomics = computed<SyncedEngineEconomics>(() =>
    computeSyncedChpEconomics(this.inspectedEngine(), this.engineOptimization())
  );

  readonly chpFuelMultiplier = computed<number>(() =>
    this.syncEngineSizeToCosts() ? this.syncedEngineEconomics().fuelMultiplier : 1.0
  );

  readonly effectiveChpBaseUpfront = computed<number>(() => {
    if (this.chpUpfrontManualOverride()) return this.lifecycleOverrides().chp.upfrontCost;
    if (this.syncEngineSizeToCosts()) return this.syncedEngineEconomics().baseUpfrontCost;
    return DEFAULT_LIFECYCLE_PROFILES.chp.upfrontCost;
  });

  readonly effectiveChpAnnualMaint = computed<number>(() => {
    if (this.chpMaintManualOverride()) return this.lifecycleOverrides().chp.annualMaintenance;
    if (this.syncEngineSizeToCosts()) return this.syncedEngineEconomics().annualMaintenance;
    return DEFAULT_LIFECYCLE_PROFILES.chp.annualMaintenance;
  });

  /**
   * 12-month apples-to-apples ACTUAL out-of-pocket fuel cost per system (NO double counting).
   * CHP pays only its actual gas burned (scaled by active engine efficiency);
   * separate systems pay HVAC fuel + separate DHW / pool / dryer loads under TOU rates.
   */
  readonly annualFuelBySystem = computed<Record<LifecycleSystemKey, number>>(() => {
    const gFactor = this.gasFactor();
    const eWinter = this.winterElecFactor();
    const eSummer = this.summerElecFactor();
    const chpMult = this.chpFuelMultiplier();
    const winterLoad = this.annualWinterTherms();
    const summerLoad = this.annualSummerTherms();
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();

    const separateWinter = dryer ? 0.25 * eWinter * winterLoad : 0;
    const separateSummer =
      ((dhw ? 1.16 * gFactor : 0) +
        (pool ? 1.24 * gFactor : 0) +
        (dryer ? 0.42 * eSummer : 0)) *
      summerLoad;

    const winterChp = Math.max(0, 1.34 * chpMult * gFactor - 0.06 * eWinter) * winterLoad;
    const summerChp =
      Math.max(0, (pool ? 1.52 : 1.79) * chpMult * gFactor - 0.07 * eSummer) * summerLoad;

    const winterFurnace = (1187 / 600) * gFactor * winterLoad;
    const summerFurnace = (6.565 / 3.3) * eSummer * summerLoad;

    const winterHp = (1576 / 600) * eWinter * winterLoad;
    const summerHp = (6.565 / 4.2) * eSummer * summerLoad;

    const winterBase = (3939 / 600) * eWinter * winterLoad;
    const summerBase = (6.565 / 2.4) * eSummer * summerLoad;

    return {
      chp: Math.round(winterChp + summerChp),
      furnace: Math.round(winterFurnace + summerFurnace + separateWinter + separateSummer),
      heatpump: Math.round(winterHp + summerHp + separateWinter + separateSummer),
      baseboard: Math.round(winterBase + summerBase + separateWinter + separateSummer),
    };
  });

  readonly tenYearSeries = computed<TenYearSeries[]>(() => {
    const overrides = this.lifecycleOverrides();
    const fuelMap = this.annualFuelBySystem();
    const addonCap = this.activeAddonCapitalCost();
    const chpBaseUpfront = this.effectiveChpBaseUpfront();
    const chpMaint = this.effectiveChpAnnualMaint();
    const taxCredit25c = this.taxCredit25cEnabled() ? TAX_CREDIT_25C_HEAT_PUMP : 0;

    return LIFECYCLE_ORDER.map((key) => {
      const profile = DEFAULT_LIFECYCLE_PROFILES[key];
      const ov = overrides[key];
      const baseUpfront =
        key === 'chp'
          ? chpBaseUpfront + addonCap
          : key === 'heatpump'
            ? Math.max(0, ov.upfrontCost - taxCredit25c)
            : ov.upfrontCost;
      const upfrontCost = Math.round(baseUpfront);
      const annualMaintenance = Math.round(key === 'chp' ? chpMaint : ov.annualMaintenance);
      const annualFuel = fuelMap[key];
      const annualOperating = annualFuel + annualMaintenance;

      const points: TenYearPoint[] = [];
      for (let year = 0; year <= 10; year++) {
        const fuelTotal = annualFuel * year;
        const maintenanceTotal = annualMaintenance * year;
        points.push({
          year,
          cumulative: upfrontCost + fuelTotal + maintenanceTotal,
          fuelTotal,
          maintenanceTotal,
        });
      }

      return {
        key,
        label: profile.label,
        shortLabel: profile.shortLabel,
        upfrontCost,
        annualFuel,
        annualMaintenance,
        annualOperating,
        tenYearTotal: points[10].cumulative,
        strokeLight: profile.strokeLight,
        strokeDark: profile.strokeDark,
        dotClass: profile.dotClass,
        points,
      };
    });
  });

  /**
   * 12-month greenhouse gas emissions comparison (EPA combustion + eGRID electricity + optional CH4 leakage).
   * Matched across identical DHW, pool, and dryer household services so comparison is strictly apples-to-apples.
   */
  readonly systemEmissions = computed<SystemEmissionsRow[]>(() => {
    const winterLoad = this.annualWinterTherms();
    const summerLoad = this.annualSummerTherms();
    const chpMult = this.chpFuelMultiplier();
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();
    const gridKgPerKwh = this.gridCo2KgPerKwh();
    const methaneFactor = this.includeMethaneLeakage() ? METHANE_UPSTREAM_KG_CO2E_PER_THERM : 0;

    // Separate DHW / pool / dryer thermal & electric equivalents displaced by CHP
    const sepDhwTherms = dhw ? (1.16 / BASE_GAS_RATE) * summerLoad : 0;
    const sepPoolTherms = pool ? (1.24 / BASE_GAS_RATE) * summerLoad : 0;
    const sepDryerKwh = dryer
      ? ((0.25 / BASE_ELECTRIC_RATE) * winterLoad + (0.42 / BASE_ELECTRIC_RATE) * summerLoad)
      : 0;
    const sepBlowerKwh =
      (0.06 / BASE_ELECTRIC_RATE) * winterLoad + (0.07 / BASE_ELECTRIC_RATE) * summerLoad;

    // Small backup resistance electricity penalty only if engine is undersized (<100% thermal peak coverage)
    const chpBackupFrac = this.syncEngineSizeToCosts()
      ? this.inspectedEngine().electricBackupPct / 100
      : 0;
    const chpBackupKwh = chpBackupFrac > 0 ? chpBackupFrac * winterLoad * 29.3 : 0;

    const specs: Array<{
      key: LifecycleSystemKey;
      label: string;
      shortLabel: string;
      barClass: string;
      highlight: boolean;
      gasTherms: number;
      elecKwh: number;
    }> = [
      {
        key: 'chp',
        label: 'Gas-Engine CHP Heat Pump',
        shortLabel: 'Gas-Engine CHP',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        gasTherms:
          (1.34 / BASE_GAS_RATE) * chpMult * winterLoad +
          ((pool ? 1.52 : 1.79) / BASE_GAS_RATE) * chpMult * summerLoad,
        elecKwh: chpBackupKwh,
      },
      {
        key: 'furnace',
        label: 'Gas Furnace + Central AC',
        shortLabel: 'Furnace + AC',
        barClass: 'bg-sky-600 dark:bg-sky-500',
        highlight: false,
        gasTherms: (1187 / 600 / BASE_GAS_RATE) * winterLoad + sepDhwTherms + sepPoolTherms,
        elecKwh:
          (6.565 / 3.3 / BASE_ELECTRIC_RATE) * summerLoad + sepBlowerKwh + sepDryerKwh,
      },
      {
        key: 'heatpump',
        label: 'Cold-Climate Electric Heat Pump',
        shortLabel: 'Electric HP',
        barClass: 'bg-indigo-600 dark:bg-indigo-400',
        highlight: false,
        gasTherms: sepDhwTherms + sepPoolTherms,
        elecKwh:
          (1576 / 600 / BASE_ELECTRIC_RATE) * winterLoad +
          (6.565 / 4.2 / BASE_ELECTRIC_RATE) * summerLoad +
          sepBlowerKwh +
          sepDryerKwh,
      },
      {
        key: 'baseboard',
        label: 'Electric Baseboard + Window AC',
        shortLabel: 'Baseboard + AC',
        barClass: 'bg-rose-600 dark:bg-rose-500',
        highlight: false,
        gasTherms: sepDhwTherms + sepPoolTherms,
        elecKwh:
          (3939 / 600 / BASE_ELECTRIC_RATE) * winterLoad +
          (6.565 / 2.4 / BASE_ELECTRIC_RATE) * summerLoad +
          sepBlowerKwh +
          sepDryerKwh,
      },
    ];

    return specs.map((sp) => {
      const directCo2Tons = (sp.gasTherms * EPA_GAS_KG_CO2_PER_THERM) / 1000;
      const methaneCo2eTons = (sp.gasTherms * methaneFactor) / 1000;
      const electricCo2Tons = (sp.elecKwh * gridKgPerKwh) / 1000;
      const totalAnnualTons = directCo2Tons + methaneCo2eTons + electricCo2Tons;
      return {
        key: sp.key,
        label: sp.label,
        shortLabel: sp.shortLabel,
        annualGasTherms: Math.round(sp.gasTherms),
        annualElecKwh: Math.round(sp.elecKwh),
        directCo2Tons: Number(directCo2Tons.toFixed(2)),
        methaneCo2eTons: Number(methaneCo2eTons.toFixed(2)),
        electricCo2Tons: Number(electricCo2Tons.toFixed(2)),
        totalAnnualTons: Number(totalAnnualTons.toFixed(2)),
        tenYearTons: Number((totalAnnualTons * 10).toFixed(1)),
        barClass: sp.barClass,
        highlight: sp.highlight,
      };
    });
  });

  readonly paybackSummary = computed<PaybackSummary>(() => {
    const baselineKey = this.paybackBaselineId();
    const all = this.tenYearSeries();
    const chp = all.find((s) => s.key === 'chp')!;
    const baseline = all.find((s) => s.key === baselineKey)!;

    const upfrontPremium = chp.upfrontCost - baseline.upfrontCost;
    const annualOperatingSavings = baseline.annualOperating - chp.annualOperating;
    const tenYearAdvantage = baseline.tenYearTotal - chp.tenYearTotal;

    if (upfrontPremium <= 0 && annualOperatingSavings >= 0) {
      return {
        baselineKey,
        baselineLabel: baseline.shortLabel,
        upfrontPremium,
        annualOperatingSavings,
        yearsExact: 0,
        displayLabel: 'Immediate',
        tenYearAdvantage,
        verdictNote: `Lower upfront and lower annual cost vs. ${baseline.shortLabel}.`,
      };
    }

    if (annualOperatingSavings <= 0) {
      return {
        baselineKey,
        baselineLabel: baseline.shortLabel,
        upfrontPremium,
        annualOperatingSavings,
        yearsExact: null,
        displayLabel: '> 10 yrs',
        tenYearAdvantage,
        verdictNote: `Operating savings do not offset engine maintenance at current rates and loads.`,
      };
    }

    const rawYears = upfrontPremium / annualOperatingSavings;
    if (rawYears <= 10) {
      return {
        baselineKey,
        baselineLabel: baseline.shortLabel,
        upfrontPremium,
        annualOperatingSavings,
        yearsExact: Number(rawYears.toFixed(1)),
        displayLabel: `${rawYears.toFixed(1)} yrs`,
        tenYearAdvantage,
        verdictNote: `Breaks even in year ${rawYears.toFixed(1)}; saves ${this.formatCurrency(tenYearAdvantage, 0)} net over 10 yrs.`,
      };
    }

    return {
      baselineKey,
      baselineLabel: baseline.shortLabel,
      upfrontPremium,
      annualOperatingSavings,
      yearsExact: null,
      displayLabel: '> 10 yrs',
      tenYearAdvantage,
      verdictNote: `Simple payback ~${rawYears.toFixed(1)} yrs at current rates (${this.formatCurrency(Math.abs(tenYearAdvantage), 0)} behind at yr 10).`,
    };
  });

  readonly crossoverMarker = computed<CrossoverMarker>(() => {
    const summary = this.paybackSummary();
    const chp = this.tenYearSeries().find((s) => s.key === 'chp')!;
    if (summary.yearsExact === null || summary.yearsExact === 0) {
      return {
        baselineKey: summary.baselineKey,
        baselineLabel: summary.baselineLabel,
        yearExact: null,
        costAtCrossover: null,
        label: summary.displayLabel,
      };
    }
    const costAtCrossover = Math.round(chp.upfrontCost + chp.annualOperating * summary.yearsExact);
    return {
      baselineKey: summary.baselineKey,
      baselineLabel: summary.baselineLabel,
      yearExact: summary.yearsExact,
      costAtCrossover,
      label: `Break-even ${summary.yearsExact.toFixed(1)} yrs`,
    };
  });

  readonly computedSystems = computed<ComputedHvacSystem[]>(() => {
    const data = this.activeDataset();
    const gFactor = this.gasFactor();
    const eFactor = this.activeSeasonElecFactor();
    const chpMult = this.chpFuelMultiplier();
    const dryerCredit = this.dryerCreditPerTherm();
    const load = this.therms();
    const seriesByKey = new Map(this.tenYearSeries().map((s) => [s.key, s]));

    const dhwEnabled = this.dhwAddonEnabled();
    const isSummer = this.season() === 'summer';
    const separateDhwAdd = isSummer && dhwEnabled ? 1.16 * gFactor : 0;
    const separateDryerAdd = dryerCredit;

    const rawSystems = data.systems.map((sys, idx) => {
      const isChp = idx === 0;
      const gasComponent = sys.gasCostPerTherm * (isChp ? chpMult : 1) * gFactor;
      const baseCostPerTherm = gasComponent + sys.elecCostPerTherm * eFactor;
      const extraSeparate = isChp ? 0 : separateDhwAdd + separateDryerAdd;
      const rawCost = isChp ? Math.max(0, baseCostPerTherm) : baseCostPerTherm + extraSeparate;
      const costPerTherm = Number(rawCost.toFixed(2));
      const seasonTotal = Math.round(costPerTherm * load);
      const lcKey = SYSTEM_TO_LIFECYCLE_KEY[sys.id] ?? 'furnace';
      const lc = seriesByKey.get(lcKey)!;

      const addedNotes: string[] = [];
      if (!isChp && separateDhwAdd > 0) addedNotes.push(`+$${separateDhwAdd.toFixed(2)}/thm sep. DHW`);
      if (!isChp && separateDryerAdd > 0) addedNotes.push(`+$${separateDryerAdd.toFixed(2)}/thm sep. dryer`);

      const chpEngineTag =
        isChp && this.syncEngineSizeToCosts()
          ? ` · ${this.inspectedEngine().displacementL.toFixed(2)}L engine`
          : '';
      const hpTaxTag =
        lcKey === 'heatpump' && this.taxCredit25cEnabled()
          ? ' (incl. -$2k 25C tax credit)'
          : '';

      return {
        id: sys.id,
        name: isChp && dryerCredit > 0 ? `${sys.name} + Hybrid Dryer` : sys.name,
        subtitle:
          isChp && dryerCredit > 0
            ? `${sys.subtitle} + Exhaust-Boosted Tank Dryer Coil`
            : addedNotes.length
              ? `${sys.subtitle} (+ matched sep. loads)`
              : `${sys.subtitle}${hpTaxTag}`,
        source: sys.source,
        efficiency: isChp && this.syncEngineSizeToCosts()
          ? `${this.inspectedEngine().combinedEffPct.toFixed(0)}% (${this.inspectedEngine().displacementL.toFixed(2)}L)`
          : sys.efficiency,
        costPerTherm,
        seasonTotal,
        isCredit: false,
        verdictLabel: sys.verdictLabel,
        barClass: sys.barClass,
        highlight: sys.highlight,
        tradeoff: addedNotes.length
          ? `${sys.tradeoff}; incl. ${addedNotes.join(', ')}`
          : isChp && dryerCredit > 0
            ? `${sys.tradeoff}; avoids ~$${dryerCredit.toFixed(2)}/thm electric dryer bill${chpEngineTag}`
            : `${sys.tradeoff}${chpEngineTag}`,
        upfrontCost: lc.upfrontCost,
        annualMaintenance: lc.annualMaintenance,
        tenYearTotal: lc.tenYearTotal,
        costDeltaVsChp: 0,
      };
    });

    const chpTotal = rawSystems[0]?.seasonTotal ?? 0;
    return rawSystems.map((sys, idx) => ({
      ...sys,
      costDeltaVsChp: idx === 0 ? 0 : sys.seasonTotal - chpTotal,
    }));
  });

  readonly maxAbsSeasonCost = computed<number>(() => {
    const values = this.computedSystems().map((s) => Math.abs(s.seasonTotal));
    return Math.max(1, ...values);
  });

  readonly walkthroughSteps = computed<WalkthroughStep[]>(() => {
    const base = [...this.activeDataset().walkthrough];
    if (this.dryerLoopEnabled()) {
      base.push({
        num: 4,
        accentClass: 'text-amber-700 dark:text-amber-400',
        numBgClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        title: 'Hybrid Tank-Buffered Dryer Loop',
        desc: 'An exhaust water jacket superheats your hot water tank to 145–155°F as a thermal battery. Whenever you run laundry—even with the engine off—a circulator pump feeds a sealed hydronic air coil in your dryer intake.',
      });
    }
    return base;
  });

  readonly activePros = computed<EngineeringPoint[]>(() => {
    const list = [...this.activeDataset().pros];
    if (this.dryerLoopEnabled()) {
      list.push({
        lead: 'Hybrid Exhaust-Boosted Tank + Dryer Loop',
        body: `An exhaust water jacket keeps your hot water tank at 145–155°F so a sealed hydronic coil heats your clothes dryer anytime—with zero exhaust-to-lint fire or CO risk (~$${this.dryerCreditPerTherm().toFixed(2)}/therm saved).`,
      });
    }
    return list;
  });

  readonly heroSavings = computed<HeroSavingsSummary>(() => {
    const systems = this.computedSystems();
    const load = this.therms();
    const dryerSavingsTotal = Math.round(this.dryerCreditPerTherm() * load);
    const dryerNote = this.dryerLoopEnabled()
      ? ` (avoids ~${this.formatCurrency(dryerSavingsTotal, 0)} sep. dryer)`
      : '';
    const gFactor = this.gasFactor();

    if (this.season() === 'winter') {
      const chp = systems[0].seasonTotal;
      const furnace = systems[1].seasonTotal;
      const hp = systems[2].seasonTotal;
      return {
        headlineValue: this.formatCurrency(furnace - chp, 0),
        accentClass: 'text-emerald-400',
        primaryRef: 'vs. Gas Furnace',
        secondaryDetail: `Saves ${this.formatCurrency(hp - chp, 0)} compared to an electric heat pump over ${load} therms${dryerNote}.`,
        dryerSavingsTotal,
      };
    }

    if (this.summerSink() === 'pool') {
      const chpActual = systems[0].seasonTotal;
      const stdAcPool = systems[2].seasonTotal;
      const dhwAvoided = Math.round((this.dhwAddonEnabled() ? 1.16 : 0) * gFactor * load);
      const poolAvoided = Math.round(1.24 * gFactor * load);
      return {
        headlineValue: this.formatCurrency(stdAcPool - chpActual, 0),
        accentClass: 'text-cyan-300',
        primaryRef: 'vs. Electric AC + Separate Pool & DHW',
        secondaryDetail: `Actual CHP gas bill: ${this.formatCurrency(chpActual, 0)} (avoids ~${this.formatCurrency(poolAvoided, 0)} pool${dhwAvoided > 0 ? ' + ' + this.formatCurrency(dhwAvoided, 0) + ' DHW' : ''}${dryerNote}).`,
        dryerSavingsTotal,
      };
    }

    const chpCool = systems[0].seasonTotal;
    const highEff = systems[1].seasonTotal;
    const stdAc = systems[2].seasonTotal;
    const dhwAvoided = Math.round((this.dhwAddonEnabled() ? 1.16 : 0) * gFactor * load);
    return {
      headlineValue: this.formatCurrency(stdAc - chpCool, 0),
      accentClass: 'text-sky-300',
      primaryRef: 'vs. Standard Electric AC + Gas DHW',
      secondaryDetail: `Actual CHP gas bill: ${this.formatCurrency(chpCool, 0)}${dhwAvoided > 0 ? ` (avoids ~${this.formatCurrency(dhwAvoided, 0)} separate DHW)` : ''}${dryerNote}; beats SEER2 20 by ${this.formatCurrency(highEff - chpCool, 0)}.`,
      dryerSavingsTotal,
    };
  });

  readonly summaryText = computed<string>(() => {
    const data = this.activeDataset();
    const zone = this.activeZone();
    const load = this.therms();
    const presetLabel = this.activePreset()?.name ?? 'Custom';
    const payback = this.paybackSummary();
    const dryerTag = this.dryerLoopEnabled() ? ' + Hybrid Dryer Loop' : '';
    const touTag = this.touEnabled() ? ` | TOU ${this.touPeakMultiplier().toFixed(2)}x peak` : '';
    const creditTag = this.taxCredit25cEnabled() ? ' | -$2k 25C Credit' : '';
    const header = `Home ${data.seasonName}${dryerTag} HVAC Comparison — IECC ${zone.shortLabel} (${zone.name}, ${this.homeSqFt().toLocaleString()} sq ft ${this.activeInsulation().shortLabel}) | ${load} Therms | Rates: ${presetLabel} ($${this.gasRate().toFixed(2)}/thm gas, $${this.electricRate().toFixed(3)}/kWh elec${touTag}${creditTag})`;
    const lines = this.computedSystems().map((sys, idx) => {
      const totalLabel = this.formatCurrency(sys.seasonTotal, 0);
      const deltaPart =
        idx === 0
          ? ' | Gas-Engine baseline'
          : sys.costDeltaVsChp >= 0
            ? ` | +${this.formatCurrency(sys.costDeltaVsChp, 0)} more than Gas-Engine`
            : ` | ${this.formatCurrency(-sys.costDeltaVsChp, 0)} less than Gas-Engine`;
      return `• ${sys.name}: ${this.formatCurrency(sys.costPerTherm, 2)}/thm | ${totalLabel}/${data.seasonName.toLowerCase()}${deltaPart} | 10-yr total ${this.formatCurrency(sys.tenYearTotal, 0)}`;
    });
    const footer = `Estimated CHP Payback (${payback.baselineLabel}): ${payback.displayLabel} — ${payback.verdictNote}`;
    return [header, ...lines, footer].join('\n');
  });

  readonly briefingAddons = computed<BriefingAddon[]>(() => {
    const gFactor = this.gasFactor();
    const eWinter = this.winterElecFactor();
    const eSummer = this.summerElecFactor();
    const winterLoad = this.annualWinterTherms();
    const summerLoad = this.annualSummerTherms();
    const dhwSummerCredit = 1.16 * gFactor;
    const poolSummerCredit = 1.24 * gFactor;
    const dryerWinterCredit = 0.25 * eWinter;
    const dryerSummerCredit = 0.42 * eSummer;
    const dhwAnnual = Math.round(dhwSummerCredit * summerLoad);
    const poolAnnual = Math.round(poolSummerCredit * summerLoad);
    const dryerAnnual = Math.round(dryerWinterCredit * winterLoad + dryerSummerCredit * summerLoad);

    return [
      {
        id: 'dhw',
        index: '01',
        name: 'Domestic Hot Water Heater Loop',
        seasonScope: 'Summer & Shoulder Seasons',
        enabled: this.dhwAddonEnabled(),
        efficiencyBoostPct: 25,
        creditLabel: `avoids ${this.formatCurrency(dhwSummerCredit, 2)}/thm sep. DHW`,
        annualCreditValue: dhwAnnual,
        capitalCostIncrement: ADDON_CAPITAL_COSTS.dhw,
        tempTier: '120–140°F potable tank',
        keyComponent: 'Vented double-wall heat exchanger coil',
        summary:
          'Redirects engine coolant (+38 units) and exhaust flue heat (+27 units) into your domestic hot water tank whenever cooling runs, displacing separate water-heater fuel.',
        efficiencyMechanism:
          'Captures waste heat that would otherwise vent outdoors during summer AC operation, lifting combined system efficiency from ~150% to ~175%.',
        safeguardNote:
          'Code-compliant double-wall coil separates coolant from tap water; a 3-way thermostatic bypass dumps heat at 140°F.',
        accentTextClass: 'text-orange-700 dark:text-orange-400',
        activeBorderClass: 'border-orange-500/70 dark:border-orange-500/60 ring-1 ring-orange-500/20',
        activeButtonClass: 'bg-orange-600 hover:bg-orange-700 text-white border-orange-600',
      },
      {
        id: 'pool',
        index: '02',
        name: 'Swimming Pool Condenser Dump',
        seasonScope: 'Summer Peak Cooling',
        enabled: this.summerSink() === 'pool',
        efficiencyBoostPct: 120,
        creditLabel: `avoids ${this.formatCurrency(poolSummerCredit, 2)}/thm sep. pool gas`,
        annualCreditValue: poolAnnual,
        capitalCostIncrement: ADDON_CAPITAL_COSTS.pool,
        tempTier: '78–84°F thermal sink',
        keyComponent: 'Marine-grade titanium heat exchanger',
        summary:
          'Replaces the outdoor air condenser with a water-cooled titanium coil that rejects indoor house heat (~125 units) plus hot water overflow straight into your swimming pool.',
        efficiencyMechanism:
          'Condensing against 80°F water instead of 95°F air lowers refrigerant head pressure—cutting engine fuel burn by ~12–15% while displacing separate gas pool-heater fuel.',
        safeguardNote:
          'Corrosion-resistant titanium coil required for chlorine or salt water; interlocks with pool pump and bypasses above 86°F.',
        accentTextClass: 'text-cyan-700 dark:text-cyan-400',
        activeBorderClass: 'border-cyan-600/70 dark:border-cyan-500/60 ring-1 ring-cyan-600/20',
        activeButtonClass: 'bg-cyan-700 hover:bg-cyan-800 text-white border-cyan-700',
      },
      {
        id: 'dryer',
        index: '03',
        name: 'Hybrid Tank-Dryer Loop',
        seasonScope: 'Year-Round Laundry',
        enabled: this.dryerLoopEnabled(),
        efficiencyBoostPct: 18,
        creditLabel: `${this.formatCurrency(dryerWinterCredit, 2)} winter / ${this.formatCurrency(dryerSummerCredit, 2)} summer`,
        annualCreditValue: dryerAnnual,
        capitalCostIncrement: ADDON_CAPITAL_COSTS.dryer,
        tempTier: '145–155°F buffered coil',
        keyComponent: 'Hydronic air-to-water intake coil',
        summary:
          'An exhaust water jacket superheats the hot water tank to 145–155°F so a sealed circulator loop feeds your clothes dryer intake coil whenever laundry runs.',
        efficiencyMechanism:
          'Turns the water tank into a thermal battery that displaces ~92% of electric resistance dryer load even while the engine is switched off.',
        safeguardNote:
          'Zero exhaust gas ever passes near dryer lint—eliminating fire and carbon monoxide risks while sustaining rapid dry times.',
        accentTextClass: 'text-amber-700 dark:text-amber-400',
        activeBorderClass: 'border-amber-600/70 dark:border-amber-500/60 ring-1 ring-amber-600/20',
        activeButtonClass: 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600',
      },
    ];
  });

  /** Actual out-of-pocket CHP fuel cost per summer cooling therm (never a fake negative credit). */
  readonly briefingSummerNetPerTherm = computed<number>(() => {
    const gFactor = this.gasFactor();
    const eSummer = this.summerElecFactor();
    const chpMult = this.chpFuelMultiplier();
    const pool = this.summerSink() === 'pool';

    const actual = (pool ? 1.52 : 1.79) * chpMult * gFactor - 0.07 * eSummer;
    return Number(Math.max(0, actual).toFixed(2));
  });

  /** Exact match with annualFuelBySystem().furnace - annualFuelBySystem().chp (no double counting). */
  readonly briefingAnnualSavings = computed<number>(() => {
    const fuel = this.annualFuelBySystem();
    return Math.round(fuel.furnace - fuel.chp);
  });

  readonly briefingEfficiencyStages = computed<EfficiencyStageRow[]>(() => {
    const gFactor = this.gasFactor();
    const eSummer = this.summerElecFactor();
    const chpMult = this.chpFuelMultiplier();
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();

    return [
      {
        id: 'core',
        label: 'Core Platform (Winter Heating / Base AC)',
        detail: 'Gas-engine compressor + belt-driven blower + winter radiator & exhaust capture',
        usefulUnits: 145,
        combinedEfficiency: '~150%',
        wasteRejected: 'Low in winter; ~72 units outdoors in summer',
        summerNetPerTherm: Number(Math.max(0, 1.79 * chpMult * gFactor - 0.07 * eSummer).toFixed(2)),
        isActiveConfig: !dhw && !pool && !dryer,
      },
      {
        id: 'core-dhw',
        label: 'Core + Hot Water Heater Loop',
        detail: 'Same gas burn also covers DHW — avoids ~$1.16/thm separate water heater bill',
        usefulUnits: 170,
        combinedEfficiency: '~175%',
        wasteRejected: 'Only overflow above 140°F tank limit',
        summerNetPerTherm: Number(Math.max(0, 1.79 * chpMult * gFactor - 0.07 * eSummer).toFixed(2)),
        isActiveConfig: dhw && !pool && !dryer,
      },
      {
        id: 'core-dhw-pool',
        label: 'Core + Hot Water + Swimming Pool Dump',
        detail: '80°F titanium pool coil lowers head pressure (actual gas ~$1.45/thm covers AC + DHW + pool)',
        usefulUnits: 295,
        combinedEfficiency: '~295%',
        wasteRejected: 'Minimal (bypass only above ~86°F pool temp)',
        summerNetPerTherm: Number(Math.max(0, 1.52 * chpMult * gFactor - 0.07 * eSummer).toFixed(2)),
        isActiveConfig: dhw && pool && !dryer,
      },
      {
        id: 'full-suite',
        label: 'Full Suite (+ Hybrid Hydronic Dryer Loop)',
        detail: 'Adds 150°F tank-buffered dryer coil — avoids ~$0.42/thm summer electric dryer bill',
        usefulUnits: 313,
        combinedEfficiency: '~313%',
        wasteRejected: 'Near-zero usable waste heat rejected year-round',
        summerNetPerTherm: Number(Math.max(0, (pool ? 1.52 : 1.79) * chpMult * gFactor - 0.07 * eSummer).toFixed(2)),
        isActiveConfig: dhw && pool && dryer,
      },
    ];
  });

  readonly briefingChecklistGroups: BriefingChecklistGroup[] = [
    {
      title: 'Mechanical & Safety Architecture',
      points: [
        {
          lead: 'Belt-Driven Air Handler',
          body: 'Eliminates the electric blower motor load across both heating and cooling modes.',
        },
        {
          lead: 'Acoustic & Vibration Isolation',
          body: 'Requires elastomeric engine mounts and an insulated mechanical cabinet for residential quietness.',
        },
        {
          lead: 'Sealed Flue & CO Monitoring',
          body: 'Exhaust stays fully sealed from house air with redundant carbon monoxide sensors inside the enclosure.',
        },
      ],
    },
    {
      title: 'Add-On Plumbing & Code Safeguards',
      points: [
        {
          lead: 'Double-Wall Potable Exchanger',
          body: 'Protects domestic tap water from engine coolant or flue gas with a vented leak-detection gap.',
        },
        {
          lead: 'Titanium Pool Loop & Interlock',
          body: 'Resists chlorine and salt corrosion while tying AC runtime to pool pump circulation.',
        },
        {
          lead: 'Automated Thermal Bypasses',
          body: 'Three-way thermostatic valves reject surplus heat if the tank hits 140–155°F or the pool exceeds 86°F.',
        },
      ],
    },
    {
      title: 'Highest-Payback Home Profiles',
      points: [
        {
          lead: 'Cold-Winter, High-Electric Areas',
          body: 'Maximizes the spread between natural gas fuel cost and elevated grid electricity rates.',
        },
        {
          lead: 'Homes With Heated Pools',
          body: 'Replacing a separate 84% gas pool heater lets one gas bill (~$1.45/thm) cover AC, DHW, and pool heating together.',
        },
        {
          lead: 'High Hot Water & Laundry Demand',
          body: 'Multi-person households fully utilize the 150°F DHW thermal battery across showers and daily dryer loads.',
        },
      ],
    },
  ];

  readonly briefingCopyText = computed<string>(() => {
    const zone = this.activeZone();
    const payback = this.paybackSummary();
    const presetLabel = this.activePreset()?.name ?? 'Custom';
    const activeAddons = this.briefingAddons()
      .filter((a) => a.enabled)
      .map(
        (a) =>
          `• ${a.name} (+${a.efficiencyBoostPct}% eff. | +${this.formatCurrency(a.capitalCostIncrement, 0)} est. hardware | ${a.creditLabel})`
      );
    const lines = [
      'Home HVAC Economics — Product Briefing',
      `Climate Zone: IECC ${zone.shortLabel} (${zone.name}) — ${zone.hdd65.toLocaleString()} HDD65 / ${zone.cdd50.toLocaleString()} CDD50 | Home: ${this.homeSqFt().toLocaleString()} sq ft (${this.activeInsulation().shortLabel})`,
      `Core System: Gas-Engine CHP Heat Pump + Belt-Driven Blower (~150% base winter efficiency)`,
      `Active Optional Add-Ons (${activeAddons.length}/3):`,
      ...(activeAddons.length ? activeAddons : ['• None selected (Core Platform only)']),
      `Combined Peak Efficiency: ~${this.briefingCombinedEfficiency()}%`,
      `Actual Summer Fuel Cost/Therm: ${this.formatCurrency(this.briefingSummerNetPerTherm(), 2)}/thm`,
      `Est. Annual Fuel Savings (${this.annualWinterTherms()} thm winter + ${this.annualSummerTherms()} thm summer): ${this.formatCurrency(this.briefingAnnualSavings(), 0)}/yr (before ~${this.formatCurrency(this.effectiveChpAnnualMaint(), 0)}/yr engine maintenance)`,
      `Simple Payback (${payback.baselineLabel}): ${payback.displayLabel}`,
      `Utility Rates (${presetLabel}): $${this.gasRate().toFixed(2)}/thm gas | $${this.electricRate().toFixed(3)}/kWh electricity${this.touEnabled() ? ` (TOU ${this.touPeakMultiplier().toFixed(2)}x)` : ''}`,
    ];
    return lines.join('\n');
  });

  readonly activeTab = signal<AppTab>('calculator');
  readonly insulationOrder = INSULATION_ORDER;
  readonly insulationProfiles = INSULATION_PROFILES;
  readonly taxCredit25cAmount = TAX_CREDIT_25C_HEAT_PUMP;

  readonly enginePresetMode = computed<EnginePresetMode | null>(() => {
    const w = this.engineLongevityWeight();
    if (w <= 0.12) return 'efficiency';
    if (Math.abs(w - 0.5) <= 0.05) return 'balanced';
    if (w >= 0.88) return 'longevity';
    return null;
  });

  setCalculatorSubTab(tab: CalculatorSubTab): void {
    this.calculatorSubTab.set(tab);
  }

  toggleSyncEngineSizeToCosts(): void {
    this.syncEngineSizeToCosts.update((v) => !v);
  }

  setHomeSqFt(sqFt: number): void {
    if (!Number.isFinite(sqFt)) return;
    const clamped = Math.min(4500, Math.max(1000, Math.round(sqFt / 100) * 100));
    this.homeSqFt.set(clamped);
    if (!this.loadIsCustom()) {
      this.syncThermsToZoneAndHome();
    }
  }

  setInsulationTier(tier: InsulationTier): void {
    this.insulationTier.set(tier);
    if (!this.loadIsCustom()) {
      this.syncThermsToZoneAndHome();
    }
  }

  toggleTouEnabled(): void {
    this.touEnabled.update((v) => !v);
  }

  setTouPeakMultiplier(mult: number): void {
    if (!Number.isFinite(mult)) return;
    this.touPeakMultiplier.set(Math.min(1.8, Math.max(1.1, Number(mult.toFixed(2)))));
  }

  toggleTaxCredit25c(): void {
    this.taxCredit25cEnabled.update((v) => !v);
  }

  toggleIncludeMethaneLeakage(): void {
    this.includeMethaneLeakage.update((v) => !v);
  }

  private syncThermsToZoneAndHome(): void {
    this.therms.set(
      this.season() === 'winter'
        ? this.scaledDefaultWinterTherms()
        : this.scaledDefaultSummerTherms()
    );
  }

  saveScenario(slot: 'A' | 'B'): void {
    const zone = this.activeZone();
    const series = this.tenYearSeries();
    const chpSeries = series.find((s) => s.key === 'chp')!;
    const furnaceSeries = series.find((s) => s.key === 'furnace')!;
    const hpSeries = series.find((s) => s.key === 'heatpump')!;
    const emissions = this.systemEmissions();
    const chpCo2 = emissions.find((e) => e.key === 'chp')!;
    const hpCo2 = emissions.find((e) => e.key === 'heatpump')!;
    const engine = this.inspectedEngine();
    const payback = this.paybackSummary();

    const activeAddons: string[] = [];
    if (this.dhwAddonEnabled()) activeAddons.push('DHW');
    if (this.summerSink() === 'pool') activeAddons.push('Pool');
    if (this.dryerLoopEnabled()) activeAddons.push('Dryer');

    const presetName = this.activePreset()?.name ?? 'Custom';
    const seasonLabel =
      this.season() === 'winter'
        ? 'Winter'
        : this.summerSink() === 'pool'
          ? 'Summer (Pool)'
          : 'Summer (Outdoor)';

    const snapshot: SavedScenarioSnapshot = {
      slot,
      savedAtLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      title: `${zone.shortLabel} · ${presetName} · ${this.homeSqFt().toLocaleString()} sq ft`,
      zoneShortLabel: zone.shortLabel,
      zoneName: zone.name,
      homeSqFt: this.homeSqFt(),
      insulationLabel: this.activeInsulation().shortLabel,
      seasonLabel,
      therms: this.therms(),
      ratePresetName: presetName,
      gasRate: this.gasRate(),
      electricRate: this.electricRate(),
      touEnabled: this.touEnabled(),
      touPeakMultiplier: this.touPeakMultiplier(),
      taxCredit25cEnabled: this.taxCredit25cEnabled(),
      addonSummary: activeAddons.length ? activeAddons.join(' + ') : 'Core Only',
      engineLiters: engine.displacementL,
      engineClass: engine.classLabel,
      chpUpfrontCost: chpSeries.upfrontCost,
      chpAnnualMaint: chpSeries.annualMaintenance,
      chpSeasonCost: this.computedSystems()[0]?.seasonTotal ?? 0,
      chpAnnualFuel: chpSeries.annualFuel,
      furnaceAnnualFuel: furnaceSeries.annualFuel,
      heatpumpAnnualFuel: hpSeries.annualFuel,
      paybackDisplay: payback.displayLabel,
      chpTenYearTotal: chpSeries.tenYearTotal,
      furnaceTenYearTotal: furnaceSeries.tenYearTotal,
      heatpumpTenYearTotal: hpSeries.tenYearTotal,
      chpAnnualTonsCo2: chpCo2.totalAnnualTons,
      heatpumpAnnualTonsCo2: hpCo2.totalAnnualTons,
      restore: {
        zoneId: this.selectedZoneId(),
        season: this.season(),
        summerSink: this.summerSink(),
        dhwAddonEnabled: this.dhwAddonEnabled(),
        dryerLoopEnabled: this.dryerLoopEnabled(),
        homeSqFt: this.homeSqFt(),
        insulationTier: this.insulationTier(),
        therms: this.therms(),
        loadIsCustom: this.loadIsCustom(),
        activePresetId: this.activePresetId(),
        gasRate: this.gasRate(),
        electricRate: this.electricRate(),
        touEnabled: this.touEnabled(),
        touPeakMultiplier: this.touPeakMultiplier(),
        taxCredit25cEnabled: this.taxCredit25cEnabled(),
        includeMethaneLeakage: this.includeMethaneLeakage(),
        syncEngineSizeToCosts: this.syncEngineSizeToCosts(),
        engineFollowOptimum: this.engineFollowOptimum(),
        customEngineLiters: this.customEngineLiters(),
        engineLongevityWeight: this.engineLongevityWeight(),
        paybackBaselineId: this.paybackBaselineId(),
      },
    };

    if (slot === 'A') this.scenarioA.set(snapshot);
    else this.scenarioB.set(snapshot);
    this.showToast(`Pinned current setup as Scenario ${slot}.`);
  }

  loadScenario(slot: 'A' | 'B'): void {
    const snap = slot === 'A' ? this.scenarioA() : this.scenarioB();
    if (!snap) return;
    const r = snap.restore;
    this.selectedZoneId.set(r.zoneId);
    this.season.set(r.season);
    this.summerSink.set(r.summerSink);
    this.dhwAddonEnabled.set(r.dhwAddonEnabled);
    this.dryerLoopEnabled.set(r.dryerLoopEnabled);
    this.homeSqFt.set(r.homeSqFt);
    this.insulationTier.set(r.insulationTier);
    this.loadIsCustom.set(r.loadIsCustom);
    this.therms.set(r.therms);
    this.activePresetId.set(r.activePresetId);
    this.gasRate.set(r.gasRate);
    this.electricRate.set(r.electricRate);
    this.touEnabled.set(r.touEnabled);
    this.touPeakMultiplier.set(r.touPeakMultiplier);
    this.taxCredit25cEnabled.set(r.taxCredit25cEnabled);
    this.includeMethaneLeakage.set(r.includeMethaneLeakage);
    this.syncEngineSizeToCosts.set(r.syncEngineSizeToCosts);
    this.engineFollowOptimum.set(r.engineFollowOptimum);
    this.customEngineLiters.set(r.customEngineLiters);
    this.engineLongevityWeight.set(r.engineLongevityWeight);
    this.paybackBaselineId.set(r.paybackBaselineId);
    this.showToast(`Loaded Scenario ${slot} into active calculator.`);
  }

  clearScenario(slot: 'A' | 'B'): void {
    if (slot === 'A') this.scenarioA.set(null);
    else this.scenarioB.set(null);
  }

  setEngineLongevityWeight(weight: number): void {
    if (!Number.isFinite(weight)) return;
    this.engineLongevityWeight.set(Math.min(1, Math.max(0, weight)));
  }

  setEnginePresetMode(mode: EnginePresetMode): void {
    if (mode === 'efficiency') this.engineLongevityWeight.set(0);
    else if (mode === 'balanced') this.engineLongevityWeight.set(0.5);
    else this.engineLongevityWeight.set(1);
    this.engineFollowOptimum.set(true);
  }

  toggleEngineCapexPenalty(): void {
    this.engineIncludeCapexPenalty.update((v) => !v);
  }

  selectEngineDisplacement(liters: number): void {
    if (!Number.isFinite(liters)) return;
    const clamped = Math.min(ENGINE_MAX_LITERS, Math.max(ENGINE_MIN_LITERS, liters));
    this.customEngineLiters.set(Number(clamped.toFixed(2)));
    this.engineFollowOptimum.set(false);
  }

  snapEngineToOptimum(): void {
    this.engineFollowOptimum.set(true);
  }

  selectClimateZone(zoneId: ClimateZoneId): void {
    this.selectedZoneId.set(zoneId);
    this.loadIsCustom.set(false);
    this.syncThermsToZoneAndHome();
  }

  resetLoadToZone(): void {
    this.loadIsCustom.set(false);
    this.syncThermsToZoneAndHome();
  }

  applyRatePreset(presetId: string): void {
    const preset = this.ratePresets.find((p) => p.id === presetId);
    if (!preset) return;
    this.activePresetId.set(preset.id);
    this.gasRate.set(preset.gasRate);
    this.electricRate.set(preset.electricRate);
  }

  setPaybackBaseline(baseline: PaybackBaselineId): void {
    this.paybackBaselineId.set(baseline);
  }

  setSelectedChartYear(year: number): void {
    this.selectedChartYear.set(Math.min(10, Math.max(0, Math.round(year))));
  }

  updateLifecycleValue(
    key: LifecycleSystemKey,
    field: 'upfrontCost' | 'annualMaintenance',
    value: number
  ): void {
    if (!Number.isFinite(value)) return;
    const clamped =
      field === 'upfrontCost'
        ? Math.min(80000, Math.max(0, Math.round(value)))
        : Math.min(5000, Math.max(0, Math.round(value)));
    if (key === 'chp' && field === 'upfrontCost') this.chpUpfrontManualOverride.set(true);
    if (key === 'chp' && field === 'annualMaintenance') this.chpMaintManualOverride.set(true);
    this.lifecycleOverrides.update((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: clamped,
      },
    }));
  }

  resetLifecycleDefaults(): void {
    this.chpUpfrontManualOverride.set(false);
    this.chpMaintManualOverride.set(false);
    this.lifecycleOverrides.set(createDefaultLifecycleOverrides());
  }

  setSeason(mode: SeasonMode): void {
    this.season.set(mode);
    this.loadIsCustom.set(false);
    this.syncThermsToZoneAndHome();
  }

  setSummerSink(sink: SummerSink): void {
    this.summerSink.set(sink);
    if (this.season() !== 'summer') {
      this.season.set('summer');
      this.loadIsCustom.set(false);
      this.syncThermsToZoneAndHome();
    }
  }

  toggleDryerLoop(): void {
    this.dryerLoopEnabled.update((v) => !v);
  }

  setTherms(value: number): void {
    const clamped = Math.min(1800, Math.max(100, Math.round(value / 50) * 50));
    this.therms.set(clamped);
    this.loadIsCustom.set(true);
  }

  setPathFilter(path: FlowPathFilter): void {
    this.pathFilter.set(path);
  }

  setGasRate(rate: number): void {
    if (!Number.isFinite(rate)) return;
    this.gasRate.set(Math.min(6, Math.max(0.4, rate)));
    this.activePresetId.set('custom');
  }

  setElectricRate(rate: number): void {
    if (!Number.isFinite(rate)) return;
    this.electricRate.set(Math.min(0.8, Math.max(0.05, rate)));
    this.activePresetId.set('custom');
  }

  resetRates(): void {
    this.activePresetId.set('baseline');
    this.gasRate.set(BASE_GAS_RATE);
    this.electricRate.set(BASE_ELECTRIC_RATE);
    this.touEnabled.set(false);
  }

  toggleTheme(): void {
    this.isDark.update((v) => !v);
  }

  formatCurrency(amount: number, decimals = 0): string {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(Math.abs(amount));
    return amount < 0 ? `-${formatted}` : formatted;
  }

  getBarWidthPercent(sys: ComputedHvacSystem): number {
    const max = this.maxAbsSeasonCost();
    return Math.max(6, Math.round((Math.abs(sys.seasonTotal) / max) * 100));
  }

  setActiveTab(tab: AppTab): void {
    this.activeTab.set(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  navigateToSection(sectionId: string): void {
    if (sectionId === 'lifecycle') this.calculatorSubTab.set('lifecycle');
    else if (sectionId === 'sizing') this.calculatorSubTab.set('sizing');
    else if (sectionId === 'compare' || sectionId === 'carbon') this.calculatorSubTab.set('compare');
    else if (sectionId === 'schematic' || sectionId === 'comparison' || sectionId === 'tradeoffs') {
      this.calculatorSubTab.set('overview');
    }

    const scrollToTarget = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (this.activeTab() !== 'calculator') {
      this.activeTab.set('calculator');
      setTimeout(scrollToTarget, 80);
    } else {
      setTimeout(scrollToTarget, 40);
    }
  }

  toggleBriefingAddon(id: BriefingAddonId): void {
    if (id === 'dhw') {
      this.dhwAddonEnabled.update((v) => !v);
    } else if (id === 'pool') {
      this.summerSink.set(this.summerSink() === 'pool' ? 'outdoor' : 'pool');
    } else {
      this.dryerLoopEnabled.update((v) => !v);
    }
  }

  openBriefingInCalculator(): void {
    this.season.set('summer');
    this.loadIsCustom.set(false);
    this.syncThermsToZoneAndHome();
    this.activeTab.set('calculator');
    this.calculatorSubTab.set('overview');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async copyActiveContent(): Promise<void> {
    if (this.activeTab() === 'briefing') {
      await this.copyText(this.briefingCopyText(), 'Product briefing copied to clipboard.');
    } else {
      await this.copySummary();
    }
  }

  async copySummary(): Promise<void> {
    await this.copyText(this.summaryText(), 'Comparison summary copied to clipboard.');
  }

  private async copyText(text: string, successMessage: string): Promise<void> {
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(textarea);
    }

    this.showToast(copied ? successMessage : 'Unable to copy automatically.');
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set(null);
      this.toastTimer = null;
    }, 2800);
  }
}
