import { Injectable, computed, effect, signal } from '@angular/core';
import {
  AppTab,
  BriefingAddon,
  BriefingAddonId,
  BriefingChecklistGroup,
  ComputedHvacSystem,
  DatasetKey,
  EfficiencyStageRow,
  EngineeringPoint,
  FlowPathFilter,
  HeroSavingsSummary,
  SeasonDataset,
  SeasonMode,
  SummerSink,
  WalkthroughStep,
} from '../models/hvac.models';

export const BASE_GAS_RATE = 1.88;
export const BASE_ELECTRIC_RATE = 0.224;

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
    heroHighlightPhrase: '100% free hot showers & dishwashing all summer',
    savingsEyebrow: 'Net Summer Savings (Cooling + DHW)',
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
    tableTitle: 'Full Summer Cooling + Hot Water Net Cost Breakdown',
    prosTitle: 'Why Water Heating Recovery Changes Summer Math',
    pros: [
      {
        lead: 'Dual-Purpose Fuel Burn',
        body: 'Every therm of gas burned to run your AC also generates ~0.65 therms of usable hot water, eliminating your separate summer water heating bill.',
      },
      {
        lead: 'Near-Zero Net Cooling Cost',
        body: 'Once you credit the gas or electricity you would have spent heating water (~$120–$380/summer), net cooling cost drops to ~$0.56/therm.',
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
        gasCostPerTherm: 0.63,
        elecCostPerTherm: -0.07,
        verdictLabel: 'Lowest Net Cost',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        tradeoff: 'Includes DHW credit + zero electric fan draw; needs outdoor dump once tank hits 140°F',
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
    heroHighlightPhrase: 'net negative operating cost once gas credits apply',
    savingsEyebrow: 'Total Summer Savings (AC + DHW + Pool)',
    savingsPrimaryRef: 'vs. Electric AC + Gas Pool & Water Heaters',
    schematicEyebrow: 'System Architecture — Summer Cooling + Pool & DHW Dump',
    schematicTitle: 'How House AC Heat & Tank Overflow Heat Your Swimming Pool',
    schematicDesc:
      'Visualizing indoor AC heat rejected into a marine-grade titanium pool heat exchanger alongside domestic hot water tank recovery.',
    pathLabels: {
      heatpump: '1. Pool Condenser',
      radiator: '2. Coolant Diverter',
      exhaust: '3. Exhaust Jacket',
    },
    tableTitle: 'Full Summer Cooling + Hot Water + Pool Heating Net Cost',
    prosTitle: 'Why a Swimming Pool is the Ultimate Summer Heat Sink',
    pros: [
      {
        lead: 'Massive Thermal Battery',
        body: 'A 15,000–25,000 gallon pool absorbs thousands of BTUs without overheating, eliminating the 140°F storage ceiling of a domestic water tank.',
      },
      {
        lead: 'Higher AC Efficiency (Lower Head Pressure)',
        body: 'Rejecting AC heat into 80°F pool water instead of 95°F summer air lowers refrigerant pressure, cutting engine fuel burn by ~12–15%.',
      },
      {
        lead: 'Eliminates Separate Pool Heater Fuel',
        body: 'Every 1 therm of cooling pumped out of your house delivers ~1.25 therms of free heat into the pool (~$1.24/therm credited vs. a separate gas pool heater).',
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
        efficiency: '295% Combined (Net Credit)',
        gasCostPerTherm: -1.92,
        elecCostPerTherm: 0,
        verdictLabel: 'Net Credit',
        barClass: 'bg-emerald-600 dark:bg-emerald-500',
        highlight: true,
        tradeoff: 'Credits both DHW ($1.16/thm) & pool heater ($1.24/thm); requires titanium exchanger',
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
        tradeoff: 'Pays for electricity to dump AC heat outdoors while burning gas to heat the pool',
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
        tradeoff: 'Double energy penalty: rejects house heat outside while buying gas for the pool',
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
        tradeoff: 'Extremely high electric bills when heating a pool alongside summer AC',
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
        title: 'Double Utility Savings Credit',
        desc: 'Saves ~$1.16/therm on domestic hot water plus ~$1.24/therm in gas pool-heater fuel, turning summer AC demand into a net seasonal energy credit.',
      },
    ],
  },
};

@Injectable({ providedIn: 'root' })
export class HvacCalculatorService {
  readonly activeTab = signal<AppTab>('calculator');
  readonly season = signal<SeasonMode>('winter');
  readonly summerSink = signal<SummerSink>('outdoor');
  readonly dhwAddonEnabled = signal<boolean>(true);
  readonly dryerLoopEnabled = signal<boolean>(false);
  readonly therms = signal<number>(600);
  readonly pathFilter = signal<FlowPathFilter>('all');
  readonly gasRate = signal<number>(BASE_GAS_RATE);
  readonly electricRate = signal<number>(BASE_ELECTRIC_RATE);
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

  readonly datasetKey = computed<DatasetKey>(() => {
    if (this.season() === 'winter') return 'winter';
    return this.summerSink() === 'pool' ? 'summer_pool' : 'summer';
  });

  readonly activeDataset = computed<SeasonDataset>(() => SEASONAL_DATA[this.datasetKey()]);

  readonly gasFactor = computed<number>(() => this.gasRate() / BASE_GAS_RATE);
  readonly elecFactor = computed<number>(() => this.electricRate() / BASE_ELECTRIC_RATE);

  readonly hasCustomRates = computed<boolean>(
    () =>
      Math.abs(this.gasRate() - BASE_GAS_RATE) > 0.001 ||
      Math.abs(this.electricRate() - BASE_ELECTRIC_RATE) > 0.001
  );

  readonly dryerCreditPerTherm = computed<number>(() => {
    if (!this.dryerLoopEnabled()) return 0;
    const base = this.season() === 'winter' ? 0.25 : 0.42;
    return base * this.elecFactor();
  });

  readonly computedSystems = computed<ComputedHvacSystem[]>(() => {
    const data = this.activeDataset();
    const gFactor = this.gasFactor();
    const eFactor = this.elecFactor();
    const dryerCredit = this.dryerCreditPerTherm();
    const load = this.therms();

    return data.systems.map((sys, idx) => {
      const baseCostPerTherm = sys.gasCostPerTherm * gFactor + sys.elecCostPerTherm * eFactor;
      const includeDryer = idx === 0 && dryerCredit > 0;
      const costPerTherm = Number((baseCostPerTherm - (includeDryer ? dryerCredit : 0)).toFixed(2));
      const seasonTotal = Math.round(costPerTherm * load);

      return {
        id: sys.id,
        name: includeDryer ? `${sys.name} + Hybrid Dryer` : sys.name,
        subtitle: includeDryer
          ? `${sys.subtitle} + Exhaust-Boosted Tank Dryer Coil`
          : sys.subtitle,
        source: sys.source,
        efficiency: sys.efficiency,
        costPerTherm,
        seasonTotal,
        isCredit: seasonTotal < 0,
        verdictLabel: sys.verdictLabel,
        barClass: sys.barClass,
        highlight: sys.highlight,
        tradeoff: includeDryer
          ? `${sys.tradeoff}; +$${dryerCredit.toFixed(2)}/thm hybrid dryer kWh credit`
          : sys.tradeoff,
      };
    });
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
      ? ` (+${this.formatCurrency(dryerSavingsTotal, 0)} dryer credit)`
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
      const chpNet = systems[0].seasonTotal;
      const stdAcPool = systems[2].seasonTotal;
      const dhwCredit = Math.round(1.16 * gFactor * load);
      const poolCredit = Math.round(1.24 * gFactor * load);
      const netLabel =
        chpNet < 0
          ? `net ${this.formatCurrency(Math.abs(chpNet), 0)} credit`
          : `net ${this.formatCurrency(chpNet, 0)} cost`;
      return {
        headlineValue: this.formatCurrency(stdAcPool - chpNet, 0),
        accentClass: 'text-cyan-300',
        primaryRef: 'vs. Electric AC + Gas Pool & DHW',
        secondaryDetail: `Credits ${this.formatCurrency(poolCredit, 0)} pool + ${this.formatCurrency(dhwCredit, 0)} DHW${dryerNote} (${netLabel}).`,
        dryerSavingsTotal,
      };
    }

    const chpCool = systems[0].seasonTotal;
    const highEff = systems[1].seasonTotal;
    const stdAc = systems[2].seasonTotal;
    const dhwCredit = Math.round(1.16 * gFactor * load);
    return {
      headlineValue: this.formatCurrency(stdAc - chpCool, 0),
      accentClass: 'text-sky-300',
      primaryRef: 'vs. Standard Electric AC + Gas DHW',
      secondaryDetail: `Includes ${this.formatCurrency(dhwCredit, 0)} free hot water${dryerNote}, beating SEER2 20 AC by ${this.formatCurrency(highEff - chpCool, 0)}.`,
      dryerSavingsTotal,
    };
  });

  readonly summaryText = computed<string>(() => {
    const data = this.activeDataset();
    const load = this.therms();
    const dryerTag = this.dryerLoopEnabled() ? ' + Hybrid Dryer Loop' : '';
    const header = `Home ${data.seasonName}${dryerTag} HVAC Cost Comparison (${load} Therms | Gas $${this.gasRate().toFixed(2)}/thm, Elec $${this.electricRate().toFixed(3)}/kWh):`;
    const lines = this.computedSystems().map((sys) => {
      const totalLabel = sys.isCredit
        ? `${this.formatCurrency(Math.abs(sys.seasonTotal), 0)} net credit`
        : this.formatCurrency(sys.seasonTotal, 0);
      return `• ${sys.name}: ${this.formatCurrency(sys.costPerTherm, 2)}/therm | ${totalLabel}/${data.seasonName.toLowerCase()}`;
    });
    return [header, ...lines].join('\n');
  });

  readonly briefingAddons = computed<BriefingAddon[]>(() => {
    const gFactor = this.gasFactor();
    const eFactor = this.elecFactor();
    const dhwSummerCredit = 1.16 * gFactor;
    const poolSummerCredit = 1.24 * gFactor;
    const dryerWinterCredit = 0.25 * eFactor;
    const dryerSummerCredit = 0.42 * eFactor;
    const dhwAnnual = Math.round(dhwSummerCredit * 250);
    const poolAnnual = Math.round(poolSummerCredit * 250);
    const dryerAnnual = Math.round(dryerWinterCredit * 600 + dryerSummerCredit * 250);

    return [
      {
        id: 'dhw',
        index: '01',
        name: 'Domestic Hot Water Heater Loop',
        seasonScope: 'Summer & Shoulder Seasons',
        enabled: this.dhwAddonEnabled(),
        efficiencyBoostPct: 25,
        creditLabel: `${this.formatCurrency(dhwSummerCredit, 2)}/thm summer credit`,
        annualCreditValue: dhwAnnual,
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
        creditLabel: `${this.formatCurrency(poolSummerCredit, 2)}/thm pool fuel credit`,
        annualCreditValue: poolAnnual,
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

  readonly briefingSummerNetPerTherm = computed<number>(() => {
    const gFactor = this.gasFactor();
    const eFactor = this.elecFactor();
    const dhw = this.dhwAddonEnabled();
    const pool = this.summerSink() === 'pool';
    const dryer = this.dryerLoopEnabled();

    // Base summer fuel burn with outdoor condenser (no DHW credit) minus shaft-driven blower credit
    let net = (pool ? 0.48 : 1.79) * gFactor - 0.07 * eFactor;
    if (dhw) net -= 1.16 * gFactor;
    if (pool) net -= 1.24 * gFactor;
    if (dryer) net -= 0.42 * eFactor;
    return Number(net.toFixed(2));
  });

  readonly briefingAnnualSavings = computed<number>(() => {
    const gFactor = this.gasFactor();
    const eFactor = this.elecFactor();
    const winterLoad = 600;
    const summerLoad = 250;

    // Winter savings vs 95% condensing gas furnace
    const winterChp = 1.34 * gFactor - 0.06 * eFactor - (this.dryerLoopEnabled() ? 0.25 * eFactor : 0);
    const winterFurnace = (1187 / 600) * gFactor;
    const winterSavings = (winterFurnace - winterChp) * winterLoad;

    // Summer savings vs SEER2 15 AC (+ separate gas DHW & pool heater when those add-ons are enabled)
    const summerBaselinePerTherm =
      (6.565 / 3.3) * eFactor +
      (this.dhwAddonEnabled() ? 1.16 * gFactor : 0) +
      (this.summerSink() === 'pool' ? 1.24 * gFactor : 0) +
      (this.dryerLoopEnabled() ? 0.42 * eFactor : 0);
    const summerChp = this.briefingSummerNetPerTherm();
    const summerSavings = (summerBaselinePerTherm - summerChp) * summerLoad;

    // When DHW is enabled, subtract the double-counted baseline credit? Wait: baseline INCLUDES the separate DHW/pool/dryer bill we replace, so baseline - net IS the true dollar savings!
    return Math.round(winterSavings + summerSavings);
  });

  readonly briefingEfficiencyStages = computed<EfficiencyStageRow[]>(() => {
    const gFactor = this.gasFactor();
    const eFactor = this.elecFactor();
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
        summerNetPerTherm: Number((1.79 * gFactor - 0.07 * eFactor).toFixed(2)),
        isActiveConfig: !dhw && !pool && !dryer,
      },
      {
        id: 'core-dhw',
        label: 'Core + Hot Water Heater Loop',
        detail: 'Double-wall tank coil absorbs coolant & exhaust heat during AC operation',
        usefulUnits: 170,
        combinedEfficiency: '~175%',
        wasteRejected: 'Only overflow above 140°F tank limit',
        summerNetPerTherm: Number((0.63 * gFactor - 0.07 * eFactor).toFixed(2)),
        isActiveConfig: dhw && !pool && !dryer,
      },
      {
        id: 'core-dhw-pool',
        label: 'Core + Hot Water + Swimming Pool Dump',
        detail: '80°F titanium pool coil boosts AC COP to ~4.4 and captures overflow heat',
        usefulUnits: 295,
        combinedEfficiency: '~295%',
        wasteRejected: 'Minimal (bypass only above ~86°F pool temp)',
        summerNetPerTherm: Number((-1.92 * gFactor).toFixed(2)),
        isActiveConfig: dhw && pool && !dryer,
      },
      {
        id: 'full-suite',
        label: 'Full Suite (+ Hybrid Hydronic Dryer Loop)',
        detail: 'Adds 150°F tank-buffered dryer coil displacing ~92% of electric laundry heat',
        usefulUnits: 313,
        combinedEfficiency: '~313%',
        wasteRejected: 'Near-zero usable waste heat rejected year-round',
        summerNetPerTherm: Number((-1.92 * gFactor - 0.42 * eFactor).toFixed(2)),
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
          body: 'Replacing a separate 84% gas pool heater turns summer cooling into a net seasonal utility credit.',
        },
        {
          lead: 'High Hot Water & Laundry Demand',
          body: 'Multi-person households fully utilize the 150°F DHW thermal battery across showers and daily dryer loads.',
        },
      ],
    },
  ];

  readonly briefingCopyText = computed<string>(() => {
    const activeAddons = this.briefingAddons()
      .filter((a) => a.enabled)
      .map((a) => `• ${a.name} (+${a.efficiencyBoostPct}% eff. | ${a.creditLabel})`);
    const lines = [
      'Home HVAC Economics — Product Briefing',
      `Core System: Gas-Engine CHP Heat Pump + Belt-Driven Blower (~150% base winter efficiency)`,
      `Active Optional Add-Ons (${activeAddons.length}/3):`,
      ...(activeAddons.length ? activeAddons : ['• None selected (Core Platform only)']),
      `Combined Peak Efficiency: ~${this.briefingCombinedEfficiency()}%`,
      `Summer Net Cost/Therm: ${this.formatCurrency(this.briefingSummerNetPerTherm(), 2)}/thm`,
      `Est. Annual Savings (600 thm winter + 250 thm summer): ${this.formatCurrency(this.briefingAnnualSavings(), 0)}/yr`,
      `Utility Rates: $${this.gasRate().toFixed(2)}/thm gas | $${this.electricRate().toFixed(3)}/kWh electricity`,
    ];
    return lines.join('\n');
  });

  setSeason(mode: SeasonMode): void {
    this.season.set(mode);
    const nextDefault = this.activeDataset().defaultTherms;
    this.therms.set(nextDefault);
  }

  setSummerSink(sink: SummerSink): void {
    this.summerSink.set(sink);
    if (this.season() !== 'summer') {
      this.season.set('summer');
      this.therms.set(this.activeDataset().defaultTherms);
    }
  }

  toggleDryerLoop(): void {
    this.dryerLoopEnabled.update((v) => !v);
  }

  setTherms(value: number): void {
    const clamped = Math.min(1200, Math.max(100, Math.round(value / 50) * 50));
    this.therms.set(clamped);
  }

  setPathFilter(path: FlowPathFilter): void {
    this.pathFilter.set(path);
  }

  setGasRate(rate: number): void {
    if (!Number.isFinite(rate)) return;
    this.gasRate.set(Math.min(6, Math.max(0.4, rate)));
  }

  setElectricRate(rate: number): void {
    if (!Number.isFinite(rate)) return;
    this.electricRate.set(Math.min(0.8, Math.max(0.05, rate)));
  }

  resetRates(): void {
    this.gasRate.set(BASE_GAS_RATE);
    this.electricRate.set(BASE_ELECTRIC_RATE);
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
    const scrollToTarget = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (this.activeTab() !== 'calculator') {
      this.activeTab.set('calculator');
      setTimeout(scrollToTarget, 60);
    } else {
      scrollToTarget();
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
    this.therms.set(250);
    this.activeTab.set('calculator');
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
