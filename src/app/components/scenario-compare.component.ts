import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import {
  SavedScenarioSnapshot,
  SystemEmissionsRow,
} from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

interface ScenarioDiffRow {
  label: string;
  aDisplay: string;
  bDisplay: string;
  deltaDisplay: string;
  deltaTone: 'good' | 'bad' | 'neutral';
}

@Component({
  selector: 'app-scenario-compare',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="space-y-8">
      <!-- 1. Side-by-Side A vs B Scenario Comparison -->
      <section
        id="compare"
        aria-label="Side-by-side A vs B scenario comparison"
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
      >
        <div
          class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div class="space-y-1">
            <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <app-icon name="scale" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Scenario Workbench</span>
            </div>
            <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Side-by-Side A vs. B Comparison
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">
              Pin two different climates, home sizes, add-on suites, engine displacements, or utility tariffs to compare head-to-head.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="hvac.saveScenario('A')"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <app-icon name="plus" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Pin Current as A</span>
            </button>
            <button
              type="button"
              (click)="hvac.saveScenario('B')"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <app-icon name="plus" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Pin Current as B</span>
            </button>
          </div>
        </div>

        <!-- Two Slot Cards -->
        <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <!-- Scenario A Card -->
          <div
            [ngClass]="
              hvac.scenarioA()
                ? 'border-emerald-500/60 dark:border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/15'
                : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/30'
            "
            class="rounded-xl border p-5 flex flex-col justify-between gap-4"
          >
            <ng-container *ngIf="hvac.scenarioA() as snapA; else emptyA">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Scenario A · Saved {{ snapA.savedAtLabel }}
                    </div>
                    <h3 class="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                      {{ snapA.title }}
                    </h3>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      (click)="hvac.loadScenario('A')"
                      class="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      (click)="hvac.clearScenario('A')"
                      class="px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div class="text-xs text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
                  <div>
                    {{ snapA.seasonLabel }} ({{ snapA.therms }} thm) · {{ snapA.insulationLabel }} ·
                    <span class="font-mono">{{ snapA.engineLiters.toFixed(2) }} L</span> engine
                  </div>
                  <div>
                    Add-ons: <strong class="text-slate-800 dark:text-slate-100">{{ snapA.addonSummary }}</strong>
                    <span *ngIf="snapA.touEnabled"> · TOU {{ snapA.touPeakMultiplier.toFixed(2) }}x</span>
                    <span *ngIf="snapA.taxCredit25cEnabled"> · -$2k 25C Credit</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs tabular-nums">
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">CHP 10-Yr</div>
                  <div class="font-mono font-bold text-slate-900 dark:text-white">
                    {{ hvac.formatCurrency(snapA.chpTenYearTotal, 0) }}
                  </div>
                </div>
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">Payback</div>
                  <div class="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {{ snapA.paybackDisplay }}
                  </div>
                </div>
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">CHP CO2e</div>
                  <div class="font-mono font-bold text-slate-900 dark:text-white">
                    {{ snapA.chpAnnualTonsCo2.toFixed(2) }} t/yr
                  </div>
                </div>
              </div>
            </ng-container>

            <ng-template #emptyA>
              <div class="space-y-3 text-center py-4">
                <div class="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Scenario A is empty
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Configure your first baseline (e.g. IECC Zone 5, Baseline rates), then pin it here to compare against an alternate home or region.
                </p>
                <button
                  type="button"
                  (click)="hvac.saveScenario('A')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <app-icon name="plus" iconClass="w-3.5 h-3.5"></app-icon>
                  <span>Pin Current Setup as Scenario A</span>
                </button>
              </div>
            </ng-template>
          </div>

          <!-- Scenario B Card -->
          <div
            [ngClass]="
              hvac.scenarioB()
                ? 'border-sky-500/60 dark:border-sky-500/50 bg-sky-50/20 dark:bg-sky-950/15'
                : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/30'
            "
            class="rounded-xl border p-5 flex flex-col justify-between gap-4"
          >
            <ng-container *ngIf="hvac.scenarioB() as snapB; else emptyB">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="text-xs font-semibold text-sky-700 dark:text-sky-400">
                      Scenario B · Saved {{ snapB.savedAtLabel }}
                    </div>
                    <h3 class="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                      {{ snapB.title }}
                    </h3>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      (click)="hvac.loadScenario('B')"
                      class="px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      (click)="hvac.clearScenario('B')"
                      class="px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div class="text-xs text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
                  <div>
                    {{ snapB.seasonLabel }} ({{ snapB.therms }} thm) · {{ snapB.insulationLabel }} ·
                    <span class="font-mono">{{ snapB.engineLiters.toFixed(2) }} L</span> engine
                  </div>
                  <div>
                    Add-ons: <strong class="text-slate-800 dark:text-slate-100">{{ snapB.addonSummary }}</strong>
                    <span *ngIf="snapB.touEnabled"> · TOU {{ snapB.touPeakMultiplier.toFixed(2) }}x</span>
                    <span *ngIf="snapB.taxCredit25cEnabled"> · -$2k 25C Credit</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs tabular-nums">
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">CHP 10-Yr</div>
                  <div class="font-mono font-bold text-slate-900 dark:text-white">
                    {{ hvac.formatCurrency(snapB.chpTenYearTotal, 0) }}
                  </div>
                </div>
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">Payback</div>
                  <div class="font-mono font-bold text-sky-700 dark:text-sky-400">
                    {{ snapB.paybackDisplay }}
                  </div>
                </div>
                <div>
                  <div class="text-slate-500 dark:text-slate-400 text-[11px]">CHP CO2e</div>
                  <div class="font-mono font-bold text-slate-900 dark:text-white">
                    {{ snapB.chpAnnualTonsCo2.toFixed(2) }} t/yr
                  </div>
                </div>
              </div>
            </ng-container>

            <ng-template #emptyB>
              <div class="space-y-3 text-center py-4">
                <div class="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Scenario B is empty
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Switch to a second region, insulation tier, engine size, or TOU / 25C policy setting, then pin it here for a diff.
                </p>
                <button
                  type="button"
                  (click)="hvac.saveScenario('B')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer"
                >
                  <app-icon name="plus" iconClass="w-3.5 h-3.5"></app-icon>
                  <span>Pin Current Setup as Scenario B</span>
                </button>
              </div>
            </ng-template>
          </div>
        </div>

        <!-- Side-by-Side Diff Table when both A and B are pinned -->
        <div
          *ngIf="diffRows().length > 0"
          class="border-t border-slate-200 dark:border-slate-800 overflow-x-auto"
        >
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr
                class="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                <th class="px-6 py-3">Metric</th>
                <th class="px-4 py-3 text-right">Scenario A</th>
                <th class="px-4 py-3 text-right">Scenario B</th>
                <th class="px-6 py-3 text-right">Delta (B - A)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm tabular-nums">
              <tr *ngFor="let row of diffRows()" class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td class="px-6 py-3 font-medium text-slate-800 dark:text-slate-200">
                  {{ row.label }}
                </td>
                <td class="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                  {{ row.aDisplay }}
                </td>
                <td class="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                  {{ row.bDisplay }}
                </td>
                <td
                  class="px-6 py-3 text-right font-mono font-semibold"
                  [ngClass]="deltaClass(row.deltaTone)"
                >
                  {{ row.deltaDisplay }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 2. Regional CO2 and Methane Emissions Comparison -->
      <section
        id="carbon"
        aria-label="Regional carbon and methane emissions comparison"
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
      >
        <div
          class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div class="space-y-1">
            <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <app-icon name="leaf" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Environmental &amp; Grid Decarbonization Check</span>
            </div>
            <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Regional CO2 &amp; Upstream Methane (CH4) Footprint
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              Annual carbon emissions across identical heating, cooling, and add-on loads using
              <strong>{{ hvac.activePreset()?.name ?? 'Baseline' }}</strong> eGRID intensity
              (<span class="font-mono">{{ hvac.gridCo2KgPerKwh().toFixed(2) }} kg CO2/kWh</span>)
              vs. natural gas (<span class="font-mono">5.30 kg/thm</span>).
            </p>
          </div>

          <button
            type="button"
            (click)="hvac.toggleIncludeMethaneLeakage()"
            [attr.aria-pressed]="hvac.includeMethaneLeakage()"
            [ngClass]="
              hvac.includeMethaneLeakage()
                ? 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500 dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            "
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
          >
            <span>Upstream CH4 Leakage (+1.12 kg/thm): {{ hvac.includeMethaneLeakage() ? 'Included' : 'Excluded' }}</span>
          </button>
        </div>

        <div class="p-6 space-y-5">
          <!-- Proportional Carbon Bars for All 4 Systems -->
          <div class="space-y-4">
            <div
              *ngFor="let row of hvac.systemEmissions(); trackBy: trackByEmissionKey"
              [ngClass]="
                row.key === lowestEmissionKey()
                  ? 'border-emerald-500/60 bg-emerald-50/30 dark:bg-emerald-950/15'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30'
              "
              class="rounded-xl border p-4 space-y-2.5"
            >
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {{ row.label }}
                  </span>
                  <span
                    *ngIf="row.key === lowestEmissionKey()"
                    class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                  >
                    · Lowest Carbon in {{ hvac.activePreset()?.name ?? 'Region' }}
                  </span>
                </div>

                <div class="flex items-baseline gap-3 font-mono tabular-nums">
                  <span class="text-base font-bold text-slate-900 dark:text-white">
                    {{ row.totalAnnualTons.toFixed(2) }} t CO2e/yr
                  </span>
                  <span class="text-xs text-slate-500 dark:text-slate-400">
                    ({{ row.tenYearTons.toFixed(1) }} t over 10 yrs)
                  </span>
                </div>
              </div>

              <!-- Stacked Segment Bar: Direct Gas + Upstream Methane + Grid Electricity -->
              <div class="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                <div
                  *ngIf="row.directCo2Tons > 0"
                  class="h-full bg-orange-500 dark:bg-orange-400 transition-all duration-300"
                  [ngStyle]="{ width: getSegmentPct(row.directCo2Tons) + '%' }"
                  title="Direct natural gas combustion CO2"
                ></div>
                <div
                  *ngIf="row.methaneCo2eTons > 0"
                  class="h-full bg-amber-400 dark:bg-amber-300 transition-all duration-300"
                  [ngStyle]="{ width: getSegmentPct(row.methaneCo2eTons) + '%' }"
                  title="Upstream supply-chain methane leakage CO2e"
                ></div>
                <div
                  *ngIf="row.electricCo2Tons > 0"
                  class="h-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-300"
                  [ngStyle]="{ width: getSegmentPct(row.electricCo2Tons) + '%' }"
                  title="Regional grid electricity generation CO2"
                ></div>
              </div>

              <!-- Breakdown Readout -->
              <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Gas burned: {{ row.annualGasTherms.toLocaleString() }} thm ({{ row.directCo2Tons.toFixed(2) }}t CO2)</span>
                  <span *ngIf="hvac.includeMethaneLeakage()">CH4 supply: {{ row.methaneCo2eTons.toFixed(2) }}t CO2e</span>
                  <span>Grid elec: {{ row.annualElecKwh.toLocaleString() }} kWh ({{ row.electricCo2Tons.toFixed(2) }}t CO2)</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Legend & Regional Insight Strip -->
          <div
            class="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300"
          >
            <div class="flex flex-wrap items-center gap-4">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-orange-500 dark:bg-orange-400"></span>
                <span>Direct Gas CO2</span>
              </span>
              <span *ngIf="hvac.includeMethaneLeakage()" class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-amber-400 dark:bg-amber-300"></span>
                <span>Upstream Methane (CH4)</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-indigo-500 dark:bg-indigo-400"></span>
                <span>Grid Electricity CO2</span>
              </span>
            </div>

            <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {{ emissionsVerdict() }}
            </p>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class ScenarioCompareComponent {
  readonly hvac = inject(HvacCalculatorService);

  readonly maxEmissionsTons = computed<number>(() => {
    const vals = this.hvac.systemEmissions().map((e) => e.totalAnnualTons);
    return Math.max(0.5, ...vals);
  });

  readonly lowestEmissionKey = computed(() => {
    const list = this.hvac.systemEmissions();
    let best = list[0];
    for (const row of list) {
      if (row.totalAnnualTons < best.totalAnnualTons) best = row;
    }
    return best.key;
  });

  readonly emissionsVerdict = computed<string>(() => {
    const list = this.hvac.systemEmissions();
    const chp = list.find((r) => r.key === 'chp')!;
    const hp = list.find((r) => r.key === 'heatpump')!;
    const furnace = list.find((r) => r.key === 'furnace')!;
    const preset = this.hvac.activePreset()?.name ?? 'current';
    const diffHp = chp.totalAnnualTons - hp.totalAnnualTons;
    const chpVsFurnacePct =
      furnace.totalAnnualTons > 0
        ? Math.round(((furnace.totalAnnualTons - chp.totalAnnualTons) / furnace.totalAnnualTons) * 100)
        : 0;

    if (diffHp > 0.15) {
      return `In ${preset}, clean grid electricity gives Electric HP a ${diffHp.toFixed(2)} t/yr carbon edge over CHP, while CHP still cuts emissions ~${chpVsFurnacePct}% vs. Furnace + AC.`;
    }
    if (diffHp < -0.15) {
      return `On ${preset}'s higher-carbon grid (${this.hvac.gridCo2KgPerKwh().toFixed(2)} kg/kWh), CHP cuts ${Math.abs(diffHp).toFixed(2)} t/yr below Electric HP and ${chpVsFurnacePct}% below Furnace + AC.`;
    }
    return `In ${preset}, Gas-Engine CHP and Electric HP are within ${Math.abs(diffHp).toFixed(2)} t CO2e/yr of each other, both well below Furnace + AC.`;
  });

  readonly diffRows = computed<ScenarioDiffRow[]>(() => {
    const a = this.hvac.scenarioA();
    const b = this.hvac.scenarioB();
    if (!a || !b) return [];

    const fmtMoneyDiff = (val: number, invertGood = false): { text: string; tone: 'good' | 'bad' | 'neutral' } => {
      if (Math.abs(val) < 1) return { text: '$0', tone: 'neutral' };
      const prefix = val > 0 ? '+' : '-';
      const good = invertGood ? val > 0 : val < 0;
      return {
        text: `${prefix}${this.hvac.formatCurrency(Math.abs(val), 0)}`,
        tone: good ? 'good' : 'bad',
      };
    };

    const upDiff = fmtMoneyDiff(b.chpUpfrontCost - a.chpUpfrontCost);
    const maintDiff = fmtMoneyDiff(b.chpAnnualMaint - a.chpAnnualMaint);
    const seasonDiff = fmtMoneyDiff(b.chpSeasonCost - a.chpSeasonCost);
    const fuelDiff = fmtMoneyDiff(b.chpAnnualFuel - a.chpAnnualFuel);
    const tenYrDiff = fmtMoneyDiff(b.chpTenYearTotal - a.chpTenYearTotal);
    const co2Delta = b.chpAnnualTonsCo2 - a.chpAnnualTonsCo2;

    return [
      {
        label: 'IECC Zone / Utility Region',
        aDisplay: `${a.zoneShortLabel} · ${a.ratePresetName}`,
        bDisplay: `${b.zoneShortLabel} · ${b.ratePresetName}`,
        deltaDisplay: a.zoneShortLabel === b.zoneShortLabel && a.ratePresetName === b.ratePresetName ? 'Same' : 'Changed',
        deltaTone: 'neutral',
      },
      {
        label: 'Home Size & Engine Size',
        aDisplay: `${a.homeSqFt.toLocaleString()} sq ft · ${a.engineLiters.toFixed(2)} L`,
        bDisplay: `${b.homeSqFt.toLocaleString()} sq ft · ${b.engineLiters.toFixed(2)} L`,
        deltaDisplay: `${b.homeSqFt - a.homeSqFt >= 0 ? '+' : ''}${(b.homeSqFt - a.homeSqFt).toLocaleString()} sq ft`,
        deltaTone: 'neutral',
      },
      {
        label: 'CHP Upfront (incl. Add-ons)',
        aDisplay: this.hvac.formatCurrency(a.chpUpfrontCost, 0),
        bDisplay: this.hvac.formatCurrency(b.chpUpfrontCost, 0),
        deltaDisplay: upDiff.text,
        deltaTone: upDiff.tone,
      },
      {
        label: 'CHP Annual Maintenance',
        aDisplay: `${this.hvac.formatCurrency(a.chpAnnualMaint, 0)}/yr`,
        bDisplay: `${this.hvac.formatCurrency(b.chpAnnualMaint, 0)}/yr`,
        deltaDisplay: `${maintDiff.text}/yr`,
        deltaTone: maintDiff.tone,
      },
      {
        label: 'Active Season CHP Bill',
        aDisplay: this.hvac.formatCurrency(a.chpSeasonCost, 0),
        bDisplay: this.hvac.formatCurrency(b.chpSeasonCost, 0),
        deltaDisplay: seasonDiff.text,
        deltaTone: seasonDiff.tone,
      },
      {
        label: '12-Mo CHP Annual Fuel',
        aDisplay: `${this.hvac.formatCurrency(a.chpAnnualFuel, 0)}/yr`,
        bDisplay: `${this.hvac.formatCurrency(b.chpAnnualFuel, 0)}/yr`,
        deltaDisplay: `${fuelDiff.text}/yr`,
        deltaTone: fuelDiff.tone,
      },
      {
        label: 'Simple Payback',
        aDisplay: a.paybackDisplay,
        bDisplay: b.paybackDisplay,
        deltaDisplay: a.paybackDisplay === b.paybackDisplay ? 'Same' : `${a.paybackDisplay} -> ${b.paybackDisplay}`,
        deltaTone: 'neutral',
      },
      {
        label: '10-Yr CHP Cumulative Spend',
        aDisplay: this.hvac.formatCurrency(a.chpTenYearTotal, 0),
        bDisplay: this.hvac.formatCurrency(b.chpTenYearTotal, 0),
        deltaDisplay: tenYrDiff.text,
        deltaTone: tenYrDiff.tone,
      },
      {
        label: 'CHP Annual Emissions',
        aDisplay: `${a.chpAnnualTonsCo2.toFixed(2)} t CO2e/yr`,
        bDisplay: `${b.chpAnnualTonsCo2.toFixed(2)} t CO2e/yr`,
        deltaDisplay:
          Math.abs(co2Delta) < 0.01
            ? '0.00 t'
            : `${co2Delta > 0 ? '+' : '-'}${Math.abs(co2Delta).toFixed(2)} t/yr`,
        deltaTone: Math.abs(co2Delta) < 0.01 ? 'neutral' : co2Delta < 0 ? 'good' : 'bad',
      },
    ];
  });

  getSegmentPct(tons: number): number {
    return Math.min(100, Math.max(0, (tons / this.maxEmissionsTons()) * 100));
  }

  deltaClass(tone: 'good' | 'bad' | 'neutral'): string {
    if (tone === 'good') return 'text-emerald-700 dark:text-emerald-400';
    if (tone === 'bad') return 'text-rose-700 dark:text-rose-400';
    return 'text-slate-500 dark:text-slate-400';
  }

  trackByEmissionKey(_index: number, item: SystemEmissionsRow): string {
    return item.key;
  }
}
