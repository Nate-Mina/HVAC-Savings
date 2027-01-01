import {
  BriefingAddonId,
  ClimateZoneId,
  ClimateZoneInfo,
  InsulationProfile,
  InsulationTier,
  LifecycleProfile,
  LifecycleSystemKey,
  RatePreset,
} from '../models/hvac.models';

/** Zone 5 (Cool) anchors directly to the original baseline loads for a 2,200 sq ft home. */
export const ANCHOR_HDD65 = 6300;
export const ANCHOR_CDD50 = 1150;
export const ANCHOR_WINTER_THERMS = 600;
export const ANCHOR_SUMMER_THERMS = 250;
export const BASE_HOME_SQ_FT = 2200;

/** EPA residential combustion & upstream supply-chain emission constants */
export const EPA_GAS_KG_CO2_PER_THERM = 5.30;
export const METHANE_UPSTREAM_KG_CO2E_PER_THERM = 1.12;
export const DEFAULT_GRID_CO2_KG_PER_KWH = 0.38;

/** Federal Inflation Reduction Act Section 25C tax credit for qualified electric heat pumps */
export const TAX_CREDIT_25C_HEAT_PUMP = 2000;

export const INSULATION_PROFILES: Record<InsulationTier, InsulationProfile> = {
  leaky: {
    id: 'leaky',
    label: 'Older / Leaky Envelope',
    shortLabel: 'Leaky (1.28x)',
    loadMultiplier: 1.28,
    description: 'Pre-1980 framing, minimal air sealing, R-19 attic',
  },
  standard: {
    id: 'standard',
    label: 'Standard Code Home',
    shortLabel: 'Standard (1.0x)',
    loadMultiplier: 1.0,
    description: 'Typical 2x4/2x6 cavity insulation & double-pane glass',
  },
  tight: {
    id: 'tight',
    label: 'Air-Sealed + R-49 Attic',
    shortLabel: 'Tight (0.78x)',
    loadMultiplier: 0.78,
    description: 'Continuous exterior foam, blower-door <3 ACH50',
  },
};

export const INSULATION_ORDER: InsulationTier[] = ['leaky', 'standard', 'tight'];

export function scaleThermsFromDegreeDays(
  degreeDays: number,
  anchorDegreeDays: number,
  anchorTherms: number,
  min = 100,
  max = 1800
): number {
  const raw = (degreeDays / anchorDegreeDays) * anchorTherms;
  const rounded = Math.round(raw / 50) * 50;
  return Math.min(max, Math.max(min, rounded));
}

export const IECC_CLIMATE_ZONES: ClimateZoneInfo[] = [
  {
    id: 1,
    name: 'Very Hot',
    shortLabel: 'Zone 1',
    hdd65: 250,
    cdd50: 4550,
    moistureNote: '1A Humid (South FL, HI)',
    cities: 'Miami, FL · Honolulu, HI · Key West, FL',
    defaultWinterTherms: scaleThermsFromDegreeDays(250, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(4550, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Cooling dominates year-round. Pool condenser recovery drives nearly all savings.',
    swatchHexLight: '#c2410c',
    swatchHexDark: '#ea580c',
  },
  {
    id: 2,
    name: 'Hot',
    shortLabel: 'Zone 2',
    hdd65: 1550,
    cdd50: 3650,
    moistureNote: '2A Humid · 2B Dry',
    cities: 'Houston, TX · Phoenix, AZ · Orlando, FL · New Orleans, LA',
    defaultWinterTherms: scaleThermsFromDegreeDays(1550, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(3650, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Long cooling season with brief winter heat. Strong fit for DHW and pool heat dumping.',
    swatchHexLight: '#ea580c',
    swatchHexDark: '#f97316',
  },
  {
    id: 3,
    name: 'Warm',
    shortLabel: 'Zone 3',
    hdd65: 2850,
    cdd50: 2550,
    moistureNote: '3A Humid · 3B Dry · 3C Marine',
    cities: 'Atlanta, GA · Dallas, TX · Los Angeles, CA · Charlotte, NC',
    defaultWinterTherms: scaleThermsFromDegreeDays(2850, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(2550, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Balanced shoulder heating and heavy summer cooling keep engine runtime steady.',
    swatchHexLight: '#d97706',
    swatchHexDark: '#f59e0b',
  },
  {
    id: 4,
    name: 'Mixed',
    shortLabel: 'Zone 4',
    hdd65: 4450,
    cdd50: 1750,
    moistureNote: '4A Humid · 4B Dry · 4C Marine',
    cities: 'Washington, DC · St. Louis, MO · Seattle, WA · Nashville, TN',
    defaultWinterTherms: scaleThermsFromDegreeDays(4450, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(1750, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Four distinct seasons reward heat recapture in winter and DHW offset in summer.',
    swatchHexLight: '#65a30d',
    swatchHexDark: '#84cc16',
  },
  {
    id: 5,
    name: 'Cool',
    shortLabel: 'Zone 5',
    hdd65: 6300,
    cdd50: 1150,
    moistureNote: '5A Humid · 5B Dry · 5C Marine',
    cities: 'Chicago, IL · Boston, MA · Denver, CO · Detroit, MI',
    defaultWinterTherms: ANCHOR_WINTER_THERMS,
    defaultSummerTherms: ANCHOR_SUMMER_THERMS,
    summary: 'Heating-heavy baseline anchored to 600 winter / 250 summer therms.',
    swatchHexLight: '#0284c7',
    swatchHexDark: '#38bdf8',
  },
  {
    id: 6,
    name: 'Cold',
    shortLabel: 'Zone 6',
    hdd65: 7850,
    cdd50: 750,
    moistureNote: '6A Humid · 6B Dry',
    cities: 'Minneapolis, MN · Burlington, VT · Bozeman, MT · Green Bay, WI',
    defaultWinterTherms: scaleThermsFromDegreeDays(7850, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(750, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Long sub-freezing winters favor gas-engine CHP where electric COP declines.',
    swatchHexLight: '#2563eb',
    swatchHexDark: '#60a5fa',
  },
  {
    id: 7,
    name: 'Very Cold',
    shortLabel: 'Zone 7',
    hdd65: 9700,
    cdd50: 420,
    moistureNote: '7A/7B (Northern MN, ND, S. AK)',
    cities: 'Fargo, ND · Duluth, MN · Anchorage, AK · Caribou, ME',
    defaultWinterTherms: scaleThermsFromDegreeDays(9700, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(420, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Severe winter runtime accelerates payback against electric resistance and heat pumps.',
    swatchHexLight: '#4f46e5',
    swatchHexDark: '#818cf8',
  },
  {
    id: 8,
    name: 'Subarctic',
    shortLabel: 'Zone 8',
    hdd65: 13200,
    cdd50: 150,
    moistureNote: '8 Subarctic (Interior & N. AK)',
    cities: 'Fairbanks, AK · Barrow/Utqiagvik, AK · Nome, AK',
    defaultWinterTherms: scaleThermsFromDegreeDays(13200, ANCHOR_HDD65, ANCHOR_WINTER_THERMS),
    defaultSummerTherms: scaleThermsFromDegreeDays(150, ANCHOR_CDD50, ANCHOR_SUMMER_THERMS),
    summary: 'Extreme heating demand (~1,200+ thm cap) delivers maximum winter waste-heat capture.',
    swatchHexLight: '#6d28d9',
    swatchHexDark: '#a78bfa',
  },
];

export const IECC_ZONE_MAP: Record<ClimateZoneId, ClimateZoneInfo> = IECC_CLIMATE_ZONES.reduce(
  (acc, zone) => {
    acc[zone.id] = zone;
    return acc;
  },
  {} as Record<ClimateZoneId, ClimateZoneInfo>
);

/**
 * Curated regional residential rates grounded in 2025–2026 EIA averages.
 * Baseline preserves the original HTML's exact $1.88/therm gas and $0.224/kWh electricity.
 */
export const EIA_RATE_PRESETS: RatePreset[] = [
  {
    id: 'baseline',
    name: 'Baseline',
    states: 'Model Ref.',
    gasRate: 1.88,
    electricRate: 0.224,
    gridCo2KgPerKwh: 0.38,
    note: 'Original calculator baseline (US avg eGRID ~0.38 kg CO2/kWh)',
  },
  {
    id: 'northeast',
    name: 'Northeast',
    states: 'MA, CT, NY, NJ, ME',
    gasRate: 2.52,
    electricRate: 0.285,
    gridCo2KgPerKwh: 0.24,
    note: 'High electric & winter gas spread (0.24 kg CO2/kWh)',
  },
  {
    id: 'midwest',
    name: 'Midwest',
    states: 'IL, MI, MN, OH, WI',
    gasRate: 1.24,
    electricRate: 0.162,
    gridCo2KgPerKwh: 0.48,
    note: 'Affordable gas, coal/gas grid (0.48 kg CO2/kWh)',
  },
  {
    id: 'south',
    name: 'South',
    states: 'TX, FL, GA, NC, LA',
    gasRate: 1.56,
    electricRate: 0.148,
    gridCo2KgPerKwh: 0.39,
    note: 'Moderate rates, cooling-dominated (0.39 kg CO2/kWh)',
  },
  {
    id: 'mountain',
    name: 'Mountain',
    states: 'CO, UT, MT, WY, ID',
    gasRate: 0.98,
    electricRate: 0.132,
    gridCo2KgPerKwh: 0.52,
    note: 'Lowest gas in US, higher grid carbon (0.52 kg CO2/kWh)',
  },
  {
    id: 'pacific-nw',
    name: 'Pacific NW',
    states: 'WA, OR',
    gasRate: 1.38,
    electricRate: 0.118,
    gridCo2KgPerKwh: 0.11,
    note: 'Low-carbon hydro power favors electric HP (0.11 kg CO2/kWh)',
  },
  {
    id: 'california',
    name: 'California',
    states: 'CA',
    gasRate: 2.18,
    electricRate: 0.298,
    gridCo2KgPerKwh: 0.21,
    note: 'Steep electric tariff, clean solar grid (0.21 kg CO2/kWh)',
  },
  {
    id: 'hawaii',
    name: 'Hawaii',
    states: 'HI',
    gasRate: 5.20,
    electricRate: 0.435,
    gridCo2KgPerKwh: 0.66,
    note: 'Highest US gas & oil-fired grid (0.66 kg CO2/kWh)',
  },
];

export const DEFAULT_LIFECYCLE_PROFILES: Record<LifecycleSystemKey, LifecycleProfile> = {
  chp: {
    key: 'chp',
    label: 'Gas-Engine CHP Heat Pump',
    shortLabel: 'Gas-Engine CHP',
    upfrontCost: 14000,
    annualMaintenance: 650,
    note: 'Avg. $14k base depending on engine size needed; includes blower drive, acoustic mount & oil/plug service.',
    strokeLight: '#059669',
    strokeDark: '#34d399',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
  furnace: {
    key: 'furnace',
    label: 'Gas Furnace + Central AC',
    shortLabel: 'Furnace + AC',
    upfrontCost: 11200,
    annualMaintenance: 200,
    note: '95% condensing gas furnace paired with SEER2 15 split AC.',
    strokeLight: '#0284c7',
    strokeDark: '#38bdf8',
    dotClass: 'bg-sky-600 dark:bg-sky-400',
  },
  heatpump: {
    key: 'heatpump',
    label: 'Electric Heat Pump',
    shortLabel: 'Electric HP',
    upfrontCost: 15500,
    annualMaintenance: 220,
    note: 'Cold-climate variable-speed air-source heat pump (heating + cooling).',
    strokeLight: '#4f46e5',
    strokeDark: '#818cf8',
    dotClass: 'bg-indigo-600 dark:bg-indigo-400',
  },
  baseboard: {
    key: 'baseboard',
    label: 'Electric Baseboard + Window AC',
    shortLabel: 'Baseboard + AC',
    upfrontCost: 4800,
    annualMaintenance: 120,
    note: 'Lowest capital outlay, highest long-run operating cost.',
    strokeLight: '#e11d48',
    strokeDark: '#fb7185',
    dotClass: 'bg-rose-600 dark:bg-rose-400',
  },
};

export const LIFECYCLE_ORDER: LifecycleSystemKey[] = ['chp', 'furnace', 'heatpump', 'baseboard'];

/** Optional CHP hardware capital cost increments (editable via Assumptions drawer notice) */
export const ADDON_CAPITAL_COSTS: Record<BriefingAddonId, number> = {
  dhw: 1400, // Vented double-wall DHW coil, circulator & 3-way thermostatic valve
  pool: 2600, // Marine-grade titanium pool heat exchanger & pump interlock
  dryer: 950, // Sealed hydronic dryer intake coil & insulated buffer loop
};

/**
 * Clean recognizable US silhouettes + IECC Zone 1–8 regions in viewBox 0 0 640 390.
 * Mainland zone polygons are clipped cleanly to `US_MAINLAND_SILHOUETTE`.
 */
export const US_MAINLAND_SILHOUETTE =
  'M 68 38 L 96 42 L 155 44 L 225 46 L 302 47 L 368 48 L 383 62 L 403 65 L 415 56 L 427 64 L 422 76 L 434 79 L 444 74 L 456 76 L 463 87 L 454 96 L 468 100 L 484 96 L 502 88 L 526 83 L 542 74 L 560 66 L 570 46 L 585 45 L 594 64 L 586 80 L 574 92 L 569 105 L 578 112 L 569 119 L 556 123 L 553 136 L 541 142 L 537 156 L 531 168 L 538 179 L 528 190 L 516 205 L 499 224 L 488 242 L 486 258 L 496 286 L 501 304 L 493 313 L 485 307 L 478 286 L 471 268 L 458 258 L 441 258 L 426 263 L 412 271 L 398 269 L 388 273 L 369 270 L 352 273 L 332 282 L 315 294 L 305 314 L 296 318 L 284 306 L 270 284 L 256 266 L 241 273 L 228 266 L 214 252 L 194 250 L 172 246 L 146 244 L 122 239 L 103 231 L 91 214 L 78 198 L 69 178 L 62 152 L 58 122 L 56 92 L 59 64 Z';

export const ALASKA_SILHOUETTE =
  'M 34 316 L 52 296 L 78 288 L 114 287 L 136 293 L 146 310 L 146 348 L 160 364 L 154 373 L 139 362 L 128 349 L 108 345 L 88 348 L 66 359 L 44 368 L 36 361 L 52 348 L 48 336 L 32 332 Z';

export const IECC_MAINLAND_BANDS: Array<{
  zoneId: ClimateZoneId;
  path: string;
  labelX: number;
  labelY: number;
}> = [
  {
    zoneId: 7,
    path: 'M 250 32 L 425 32 L 425 82 L 395 79 L 348 80 L 300 84 L 250 78 Z M 552 36 L 605 36 L 605 70 L 552 70 Z',
    labelX: 326,
    labelY: 62,
  },
  {
    zoneId: 6,
    path: 'M 140 32 L 256 32 L 256 76 L 302 82 L 350 78 L 398 76 L 444 72 L 468 88 L 558 64 L 598 66 L 598 96 L 542 104 L 466 108 L 420 112 L 372 114 L 315 110 L 254 114 L 190 108 L 138 104 Z',
    labelX: 256,
    labelY: 94,
  },
  {
    zoneId: 5,
    path: 'M 90 48 L 144 48 L 144 100 L 192 105 L 254 110 L 316 106 L 374 110 L 422 108 L 470 103 L 545 98 L 588 92 L 588 128 L 538 134 L 476 138 L 418 144 L 364 146 L 304 146 L 236 144 L 170 144 L 116 134 L 90 120 Z',
    labelX: 356,
    labelY: 129,
  },
  {
    zoneId: 4,
    path: 'M 44 32 L 98 32 L 98 120 L 118 132 L 172 140 L 238 140 L 305 142 L 365 142 L 420 140 L 478 134 L 556 126 L 556 168 L 502 178 L 440 184 L 376 184 L 314 186 L 246 188 L 176 186 L 122 182 L 82 170 L 44 162 Z',
    labelX: 438,
    labelY: 162,
  },
  {
    zoneId: 3,
    path: 'M 44 156 L 86 166 L 126 178 L 180 182 L 248 184 L 316 182 L 378 180 L 442 180 L 504 174 L 548 164 L 548 214 L 486 226 L 420 228 L 352 232 L 284 234 L 222 224 L 160 222 L 106 238 L 44 238 Z',
    labelX: 416,
    labelY: 205,
  },
  {
    zoneId: 2,
    path: 'M 110 218 L 162 218 L 222 220 L 284 230 L 352 228 L 422 224 L 492 220 L 516 254 L 516 290 L 470 288 L 426 276 L 370 284 L 316 322 L 266 322 L 224 278 L 110 264 Z',
    labelX: 300,
    labelY: 266,
  },
  {
    zoneId: 1,
    path: 'M 465 282 L 516 282 L 516 322 L 465 322 Z',
    labelX: 492,
    labelY: 301,
  },
];

export const IECC_ALASKA_BANDS: Array<{
  zoneId: ClimateZoneId;
  path: string;
  labelX: number;
  labelY: number;
}> = [
  {
    zoneId: 8,
    path: 'M 26 282 L 154 282 L 154 328 L 26 328 Z',
    labelX: 96,
    labelY: 311,
  },
  {
    zoneId: 7,
    path: 'M 26 326 L 166 326 L 166 378 L 26 378 Z',
    labelX: 96,
    labelY: 344,
  },
];

export const HAWAII_ISLANDS_PATH =
  'M 192 344 m -4 0 a 4 3 0 1 0 8 0 a 4 3 0 1 0 -8 0 M 206 351 m -5 0 a 5 3.5 0 1 0 10 0 a 5 3.5 0 1 0 -10 0 M 219 357 m -4 0 a 4 3 0 1 0 8 0 a 4 3 0 1 0 -8 0 M 234 366 m -8 0 a 8 6.5 0 1 0 16 0 a 8 6.5 0 1 0 -16 0';

/** Subtle internal dashed geographic lines so the contiguous US reads effortlessly at a glance */
export const US_REFERENCE_DIVIDERS = [
  'M 118 43 L 118 190',
  'M 186 45 L 186 248',
  'M 255 46 L 255 245',
  'M 326 47 L 326 248',
  'M 392 64 L 392 246',
  'M 462 84 L 462 244',
  'M 526 82 L 526 178',
];
