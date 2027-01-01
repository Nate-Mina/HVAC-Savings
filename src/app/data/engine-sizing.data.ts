import {
  EngineBenchmark,
  EngineBenchmarkEvaluated,
  EngineOptimizationResult,
  EnginePoint,
  SyncedEngineEconomics,
} from '../models/hvac.models';

export const ENGINE_MIN_LITERS = 0.15;
export const ENGINE_MAX_LITERS = 14.0;
const GRID_STEPS = 80;

export const ENGINE_BENCHMARKS: EngineBenchmark[] = [
  {
    id: 'lawnmower',
    label: 'Lawnmower / Push Utility',
    shortLabel: 'Lawnmower',
    displacementL: 0.19,
    typicalUse: 'Walk-behind mower, pressure washer',
    architecture: 'Air-cooled single-cyl, splash lube',
    verdictHint: 'Undersized — runs flat-out & wears rapidly',
  },
  {
    id: 'atv-twin',
    label: 'ATV / Compact Twin',
    shortLabel: 'Compact Twin',
    displacementL: 0.65,
    typicalUse: 'Utility ATV, portable inverter gen.',
    architecture: 'Liquid-cooled V-twin / parallel twin',
    verdictHint: 'High part-load efficiency, shorter life',
  },
  {
    id: 'subcompact',
    label: 'Subcompact Auto / Kei',
    shortLabel: 'Subcompact I3',
    displacementL: 1.0,
    typicalUse: 'City car, commercial micro-CHP',
    architecture: 'Liquid-cooled cast block, pressure lube',
    verdictHint: 'Near-peak efficiency with solid life',
  },
  {
    id: 'sedan-i4',
    label: 'Compact Sedan Inline-4',
    shortLabel: 'Sedan I4',
    displacementL: 1.8,
    typicalUse: 'Derated sedan / industrial GHP',
    architecture: 'Low-RPM iron/aluminum I4, oil cooler',
    verdictHint: 'Longevity leader with steady thermal fit',
  },
  {
    id: 'pickup-v6',
    label: 'Light Pickup V6 / V8',
    shortLabel: 'Pickup V6/V8',
    displacementL: 4.8,
    typicalUse: 'Full-size pickup, light commercial',
    architecture: 'Multi-cylinder heavy block',
    verdictHint: 'Oversized — high friction & cycling drag',
  },
  {
    id: 'box-truck',
    label: 'Box Truck Medium-Duty',
    shortLabel: 'Box Truck',
    displacementL: 7.2,
    typicalUse: 'Delivery truck, standby genset',
    architecture: 'Heavy inline-6 commercial block',
    verdictHint: 'Wet-stacking risk & steep capital cost',
  },
  {
    id: 'tractor-trailer',
    label: 'Tractor-Trailer / Semi',
    shortLabel: 'Semi Truck',
    displacementL: 13.5,
    typicalUse: 'Class 8 long-haul semi truck',
    architecture: '13–15 L heavy turbo-diesel class',
    verdictHint: 'Severe residential mismatch (~5% load)',
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function classifyDisplacement(displacementL: number): string {
  if (displacementL < 0.35) return 'Lawnmower / Small Utility';
  if (displacementL < 0.8) return 'Compact Twin / ATV Class';
  if (displacementL < 1.3) return 'Subcompact Auto / Micro-CHP';
  if (displacementL < 2.2) return 'Compact Sedan Inline-4';
  if (displacementL < 3.6) return 'Midsize Auto / Industrial';
  if (displacementL < 6.0) return 'Pickup V6 / V8 Class';
  if (displacementL < 10.0) return 'Medium-Duty Box Truck';
  return 'Tractor-Trailer Heavy-Duty';
}

export interface EngineEvalContext {
  homePeakKw: number;
  annualHeatEqHours: number;
  /** Additional combined efficiency % contributed by enabled DHW / Pool / Dryer recovery add-ons */
  addOnBoostPct: number;
  /** True when DHW tank or pool sink cushions start/stop thermal cycling */
  hasBufferSink: boolean;
}

/**
 * Evaluates a single engine displacement (0.15 L to 14.0 L) against the home's
 * design load, annual operating hours, and thermal buffer sinks.
 */
export function evaluateEngineAtDisplacement(
  displacementL: number,
  ctx: EngineEvalContext
): Omit<EnginePoint, 'efficiencyScore' | 'longevityScore' | 'compositeScore'> {
  const D = clamp(displacementL, ENGINE_MIN_LITERS, ENGINE_MAX_LITERS);
  const { homePeakKw, annualHeatEqHours, addOnBoostPct, hasBufferSink } = ctx;

  // Quiet, continuous residential CHP derated shaft power (~1,200–2,600 RPM vs automotive redline)
  const ratedKw = 8.2 * Math.pow(D, 0.84);
  const ratedHp = ratedKw * 1.341;
  const avgDemandKw = homePeakKw * 0.70;
  const rawLoad = avgDemandKw / ratedKw;
  const loadRatio = clamp(rawLoad, 0.03, 1.0);
  const deficitFrac = rawLoad > 1.0 ? 1 - 1 / rawLoad : 0;

  // Base full-load brake thermal efficiency rises with cylinder size (lower wall heat loss)
  const baseFullLoadEff = 0.445 - 0.255 * Math.exp(-0.62 * Math.pow(D, 0.68));
  // Fixed parasitic friction & pumping loss rises modestly with multi-cylinder heavy blocks
  const frictionFrac = 0.115 + 0.052 * Math.log10(Math.max(0.2, D) / 0.2);
  // Willans-line part-load efficiency penalty
  const partLoadEffFactor = loadRatio / (loadRatio + frictionFrac * (1 - loadRatio));

  // Oversized short-cycling & thermal-mass warm-up loss (softened when DHW/Pool buffer is active)
  const cycleThreshold = hasBufferSink ? 0.30 : 0.42;
  const shortCyclePenalty =
    loadRatio < cycleThreshold
      ? 1 -
        Math.pow((cycleThreshold - loadRatio) / cycleThreshold, 1.3) *
          (hasBufferSink ? 0.28 : 0.42)
      : 1;
  // Wide-open throttle thermal loss when undersized (>80% continuous load)
  const peakStressEff = rawLoad > 0.8 ? 1 - Math.min(0.14, (rawLoad - 0.8) * 0.17) : 1;

  const brakeEff = baseFullLoadEff * partLoadEffFactor * shortCyclePenalty * peakStressEff;

  // Combined CHP thermal efficiency: shaft drives COP ~3.10 heat pump + ~89% waste-heat recovery
  // (Calibrated to ~150% core winter efficiency around 0.7–1.2 L in baseline Zone 5)
  const shaftThermal = brakeEff * 3.12;
  const wasteRecovered = (1 - brakeEff) * 0.89 * (0.87 + 0.13 * shortCyclePenalty);
  const baseCombinedPct =
    ((shaftThermal + wasteRecovered) * (1 - deficitFrac) + deficitFrac * 1.0) * 100;
  // Scale active add-on recovery proportionally (keeping severe undersizing/oversizing realistic)
  const addOnEffective = addOnBoostPct * 0.42 * (1 - deficitFrac) * (0.75 + 0.25 * shortCyclePenalty);
  const combinedEffPct = baseCombinedPct + addOnEffective;

  // Quiet operating RPM (high-rev lawnmower -> low-rev heavy truck diesel)
  const operatingRpm = Math.round(1150 + 2450 * Math.exp(-0.92 * Math.pow(D, 0.72)));

  // Mechanical B10 overhaul hours (low RPM derated automotive/industrial life vs splash-lube mower)
  const baseLifeHours = 96000 * (1 - Math.exp(-0.26 * Math.pow(D, 1.06))) + 1100;
  const highLoadWear = rawLoad > 0.65 ? 1 + Math.pow((rawLoad - 0.65) / 0.35, 1.85) * 1.65 : 1;
  const coldCycleWear =
    loadRatio < cycleThreshold
      ? 1 +
        Math.pow((cycleThreshold - loadRatio) / cycleThreshold, 1.35) *
          (hasBufferSink ? 1.55 : 2.4)
      : 1;
  // Cylinder glazing / wet-stacking / oil dilution penalty for oversized truck blocks on home loads
  const glazingPenalty = D > 3.2 ? 1 + Math.pow((D - 3.2) / 3.8, 1.15) * 0.52 : 1;

  const effectiveLifeHours = Math.round(
    baseLifeHours / (highLoadWear * coldCycleWear * glazingPenalty)
  );

  // Annual engine run hours (bigger block satisfies demand in shorter bursts)
  const annualRunHours = clamp(
    ((annualHeatEqHours * Math.min(1.0, rawLoad)) / Math.max(0.08, loadRatio)) *
      (0.30 + 0.70 * Math.min(1, loadRatio / 0.55)),
    450,
    5200
  );

  // Real-world years between major overhauls blending mechanical hours + calendar/seal aging
  const mechYears = effectiveLifeHours / annualRunHours;
  const calendarCeiling = rawLoad < 0.20 ? 15.0 + loadRatio * 20 : 24.5;
  const serviceYears = (mechYears * calendarCeiling) / (mechYears + calendarCeiling);

  // Engine capital cost + acoustic/foundation mount estimate
  const engineCapex = Math.round(2800 + 3800 * Math.pow(D, 0.90));
  const annualOverhaulReserve = Math.round((engineCapex * 0.52) / Math.max(1.2, serviceYears));
  const annualServiceCost = Math.round(160 + 85 * Math.pow(D, 0.78) + annualRunHours * 0.045);

  let statusLabel = 'Balanced Fit';
  let statusTone: EnginePoint['statusTone'] = 'good';
  if (rawLoad > 0.95) {
    statusLabel = 'Undersized (Backup Req.)';
    statusTone = 'undersized';
  } else if (rawLoad > 0.74) {
    statusLabel = 'High Duty / Fast Wear';
    statusTone = 'undersized';
  } else if (rawLoad < 0.16) {
    statusLabel = 'Severely Oversized';
    statusTone = 'oversized';
  } else if (rawLoad < 0.26) {
    statusLabel = 'Oversized / Short-Cycling';
    statusTone = 'oversized';
  }

  return {
    displacementL: Number(D.toFixed(2)),
    displacementCuIn: Math.round(D * 61.024),
    classLabel: classifyDisplacement(D),
    ratedKw: Number(ratedKw.toFixed(1)),
    ratedHp: Math.round(ratedHp),
    operatingRpm,
    loadPct: Math.round(loadRatio * 100),
    electricBackupPct: Math.round(deficitFrac * 100),
    brakeEffPct: Number((brakeEff * 100).toFixed(1)),
    combinedEffPct: Number(combinedEffPct.toFixed(1)),
    effectiveLifeHours,
    annualRunHours: Math.round(annualRunHours),
    serviceYears: Number(serviceYears.toFixed(1)),
    engineCapex,
    annualOverhaulReserve,
    annualServiceCost,
    statusLabel,
    statusTone,
  };
}

/**
 * Generates a logarithmic sweep from 0.15 L (lawnmower) to 14.0 L (tractor-trailer),
 * normalizes Efficiency and Longevity to 0–100, and finds the composite optimum.
 */
export function runEngineOptimization(
  ctx: EngineEvalContext,
  longevityWeight: number,
  includeCapexPenalty: boolean
): EngineOptimizationResult {
  const wLong = clamp(longevityWeight, 0, 1);
  const wEff = 1 - wLong;

  const rawPoints = Array.from({ length: GRID_STEPS + 1 }, (_, i) => {
    const D = ENGINE_MIN_LITERS * Math.pow(ENGINE_MAX_LITERS / ENGINE_MIN_LITERS, i / GRID_STEPS);
    return evaluateEngineAtDisplacement(D, ctx);
  });

  const minEff = Math.min(...rawPoints.map((p) => p.combinedEffPct));
  const maxEff = Math.max(...rawPoints.map((p) => p.combinedEffPct));
  const minLife = Math.min(...rawPoints.map((p) => p.serviceYears));
  const maxLife = Math.max(...rawPoints.map((p) => p.serviceYears));
  const minCap = Math.min(...rawPoints.map((p) => p.engineCapex));
  const maxCap = Math.max(...rawPoints.map((p) => p.engineCapex));

  const effSpan = Math.max(1, maxEff - minEff);
  const lifeSpan = Math.max(0.5, maxLife - minLife);
  const capSpan = Math.max(1000, maxCap - minCap);

  const scorePoint = (raw: Omit<EnginePoint, 'efficiencyScore' | 'longevityScore' | 'compositeScore'>): EnginePoint => {
    const efficiencyScore = clamp(((raw.combinedEffPct - minEff) / effSpan) * 100, 0, 100);
    const longevityScore = clamp(((raw.serviceYears - minLife) / lifeSpan) * 100, 0, 100);
    const capexPenalty = includeCapexPenalty
      ? ((raw.engineCapex - minCap) / capSpan) * 14
      : 0;
    const compositeScore = clamp(
      wEff * efficiencyScore + wLong * longevityScore - capexPenalty,
      0,
      100
    );

    return {
      ...raw,
      efficiencyScore: Number(efficiencyScore.toFixed(1)),
      longevityScore: Number(longevityScore.toFixed(1)),
      compositeScore: Number(compositeScore.toFixed(1)),
    };
  };

  const points = rawPoints.map(scorePoint);

  let optimum = points[0];
  let peakEfficiency = points[0];
  let peakLongevity = points[0];

  for (const pt of points) {
    if (pt.compositeScore > optimum.compositeScore) optimum = pt;
    if (pt.combinedEffPct > peakEfficiency.combinedEffPct) peakEfficiency = pt;
    if (pt.serviceYears > peakLongevity.serviceYears) peakLongevity = pt;
  }

  // Mark the exact optimum status label
  optimum.statusLabel = 'Optimal Size';
  optimum.statusTone = 'optimal';

  // Evaluate iconic reference benchmarks using exact same scoring normalization
  const rawBenchmarks = ENGINE_BENCHMARKS.map((b) => ({
    ...b,
    point: scorePoint(evaluateEngineAtDisplacement(b.displacementL, ctx)),
  }));

  let nearestBenchId = rawBenchmarks[0].id;
  let nearestDist = Infinity;
  for (const b of rawBenchmarks) {
    const logDist = Math.abs(Math.log(b.displacementL) - Math.log(optimum.displacementL));
    if (logDist < nearestDist) {
      nearestDist = logDist;
      nearestBenchId = b.id;
    }
  }

  const benchmarks: EngineBenchmarkEvaluated[] = rawBenchmarks.map((b) => ({
    ...b,
    isNearestOptimum: b.id === nearestBenchId,
    point:
      b.id === nearestBenchId
        ? { ...b.point, statusLabel: 'Closest Class', statusTone: 'optimal' }
        : b.point,
  }));

  const modeWord =
    wLong < 0.25 ? 'maximum fuel efficiency' : wLong > 0.75 ? 'maximum service longevity' : 'balanced efficiency & longevity';

  const recommendationHeadline = `${optimum.displacementL.toFixed(2)} L · ${optimum.classLabel}`;
  const recommendationReason = `For ${modeWord} at ${ctx.homePeakKw.toFixed(1)} kW peak home load, a derated ${optimum.displacementL.toFixed(2)} L block (~${optimum.ratedHp} hp @ ${optimum.operatingRpm.toLocaleString()} RPM) holds ~${optimum.loadPct}% load—avoiding lawnmower overload (${points[0].serviceYears.toFixed(1)} yr life) and semi-truck friction drag (${points[points.length - 1].combinedEffPct.toFixed(0)}% eff.).`;

  return {
    points,
    optimum,
    peakEfficiency,
    peakLongevity,
    benchmarks,
    homePeakKw: Number(ctx.homePeakKw.toFixed(1)),
    annualHeatEqHours: Math.round(ctx.annualHeatEqHours),
    hasBufferSink: ctx.hasBufferSink,
    recommendationHeadline,
    recommendationReason,
  };
}

/**
 * Translates an active engine selection into synchronized CHP base upfront cost
 * (anchored around the $14,000 residential average at ~1.35-1.5 L optimal size),
 * annual routine maintenance + overhaul reserve (anchored around ~$650/yr at balanced optimum),
 * and core fuel burn multiplier relative to the optimal efficiency point.
 */
export function computeSyncedChpEconomics(
  engine: EnginePoint,
  opt: EngineOptimizationResult
): SyncedEngineEconomics {
  const refEngineCapex = 7850;
  const refServiceCost = 850;
  const refCoreEff = Math.max(115, opt.optimum.combinedEffPct);

  const scaledUpfront = 14000 * (0.52 + 0.48 * (engine.engineCapex / refEngineCapex));
  const baseUpfrontCost = Math.round(clamp(scaledUpfront, 8200, 52000) / 50) * 50;

  const rawService = engine.annualOverhaulReserve + engine.annualServiceCost;
  const annualMaintenance = Math.round(clamp(650 * (rawService / refServiceCost), 380, 4200) / 10) * 10;

  const fuelMultiplier = Number(
    clamp(refCoreEff / Math.max(60, engine.combinedEffPct), 0.85, 1.85).toFixed(3)
  );

  return {
    displacementL: engine.displacementL,
    baseUpfrontCost,
    annualMaintenance,
    fuelMultiplier,
    effectiveEffPct: engine.combinedEffPct,
  };
}

