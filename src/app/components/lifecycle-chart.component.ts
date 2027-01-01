import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  LifecycleSystemKey,
  TenYearSeries,
} from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

const SVG_WIDTH = 860;
const SVG_HEIGHT = 320;
const PAD_LEFT = 68;
const PAD_RIGHT = 28;
const PAD_TOP = 24;
const PAD_BOTTOM = 42;
const PLOT_W = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

@Component({
  selector: 'app-lifecycle-chart',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      id="lifecycle"
      aria-label="10-year cumulative cost and payback timeline"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
    >
      <!-- Header -->
      <div
        class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <app-icon name="trending-up" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Total Cost of Ownership</span>
          </div>
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            10-Year Cumulative Cost &amp; Payback Timeline
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            Upfront equipment + 12-month fuel ({{ hvac.annualWinterTherms() }} winter /
            {{ hvac.annualSummerTherms() }} summer thm) + annual maintenance<span *ngIf="hvac.taxCredit25cEnabled()" class="text-indigo-600 dark:text-indigo-400 font-medium"> · -$2k 25C Credit applied</span>.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Baseline Comparison Switcher -->
          <div
            class="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label="Payback comparison baseline"
          >
            <button
              type="button"
              (click)="hvac.setPaybackBaseline('furnace')"
              [attr.aria-pressed]="hvac.paybackBaselineId() === 'furnace'"
              [ngClass]="
                hvac.paybackBaselineId() === 'furnace'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              vs. Furnace + AC
            </button>
            <button
              type="button"
              (click)="hvac.setPaybackBaseline('heatpump')"
              [attr.aria-pressed]="hvac.paybackBaselineId() === 'heatpump'"
              [ngClass]="
                hvac.paybackBaselineId() === 'heatpump'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              vs. Electric HP
            </button>
          </div>

          <!-- Assumptions Drawer Toggle -->
          <button
            type="button"
            (click)="assumptionsOpen.set(!assumptionsOpen())"
            [attr.aria-expanded]="assumptionsOpen()"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <app-icon name="sliders" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Edit Assumptions</span>
            <app-icon
              name="chevron-down"
              [iconClass]="
                assumptionsOpen()
                  ? 'w-3.5 h-3.5 rotate-180 transition-transform'
                  : 'w-3.5 h-3.5 transition-transform'
              "
            ></app-icon>
          </button>
        </div>
      </div>

      <!-- Quiet 3-Column Payback Summary Strip -->
      <div
        class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/35"
      >
        <div class="p-4 sm:px-6 space-y-0.5">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            Simple Payback (vs. {{ hvac.paybackSummary().baselineLabel }})
          </div>
          <div
            class="font-mono text-2xl font-bold tabular-nums"
            [ngClass]="
              hvac.paybackSummary().yearsExact !== null
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            "
          >
            {{ hvac.paybackSummary().displayLabel }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400">
            {{ hvac.paybackSummary().verdictNote }}
          </div>
        </div>

        <div class="p-4 sm:px-6 space-y-0.5">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            10-Year Net Advantage
          </div>
          <div
            class="font-mono text-2xl font-bold tabular-nums"
            [ngClass]="
              hvac.paybackSummary().tenYearAdvantage >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            "
          >
            {{ hvac.formatCurrency(hvac.paybackSummary().tenYearAdvantage, 0) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {{ hvac.paybackSummary().tenYearAdvantage >= 0 ? 'Lower' : 'Higher' }} 10-yr spend than
            {{ hvac.paybackSummary().baselineLabel }}
          </div>
        </div>

        <div class="p-4 sm:px-6 space-y-0.5">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            Upfront Premium &amp; Annual Op. Savings
          </div>
          <div class="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {{ hvac.formatCurrency(hvac.paybackSummary().upfrontPremium, 0) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Operating delta: {{ hvac.formatCurrency(hvac.paybackSummary().annualOperatingSavings, 0) }}/yr
            (fuel + service)
          </div>
        </div>
      </div>

      <!-- Chart Legend Toggles -->
      <div class="px-6 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Toggle systems on chart">
          <button
            *ngFor="let s of hvac.tenYearSeries(); trackBy: trackBySeriesKey"
            type="button"
            (click)="toggleSeries(s.key)"
            [attr.aria-pressed]="!isSeriesHidden(s.key)"
            [ngClass]="
              isSeriesHidden(s.key)
                ? 'opacity-40 bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-400'
            "
            class="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-medium text-slate-700 dark:text-slate-200 transition-opacity cursor-pointer"
          >
            <span class="w-2.5 h-2.5 rounded-full shrink-0" [ngClass]="s.dotClass"></span>
            <span>{{ s.shortLabel }}</span>
            <span class="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {{ formatShortDollar(s.tenYearTotal) }}
            </span>
          </button>
        </div>

        <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Inspecting Year <strong class="font-mono text-slate-900 dark:text-white">{{ hvac.selectedChartYear() }}</strong>
        </span>
      </div>

      <!-- Interactive SVG Multi-Series Line Chart -->
      <div class="px-3 sm:px-6 py-4 overflow-x-auto">
        <div class="min-w-[620px]">
          <svg
            [attr.viewBox]="'0 0 ' + svgWidth + ' ' + svgHeight"
            class="w-full h-auto block select-none"
            role="img"
            aria-label="10-year cumulative cost comparison line chart"
            xmlns="http://www.w3.org/2000/svg"
          >
            <!-- Y Gridlines & Labels -->
            <g *ngFor="let tick of yTicks()">
              <line
                [attr.x1]="padLeft"
                [attr.x2]="svgWidth - padRight"
                [attr.y1]="tick.y"
                [attr.y2]="tick.y"
                class="lifecycle-grid"
                [attr.stroke-dasharray]="tick.value === 0 ? '' : '3 3'"
                stroke-width="1"
              />
              <text
                [attr.x]="padLeft - 10"
                [attr.y]="tick.y + 4"
                text-anchor="end"
                font-size="11"
                class="lifecycle-label font-mono tabular-nums"
              >
                {{ formatAxisDollar(tick.value) }}
              </text>
            </g>

            <!-- X Axis Labels (Years 0-10) -->
            <g *ngFor="let year of years">
              <text
                [attr.x]="getX(year)"
                [attr.y]="svgHeight - 14"
                text-anchor="middle"
                font-size="11"
                [attr.font-weight]="hvac.selectedChartYear() === year ? '700' : '400'"
                class="lifecycle-label font-mono tabular-nums"
              >
                Yr {{ year }}
              </text>
            </g>

            <!-- Selected Year Vertical Guide -->
            <line
              [attr.x1]="getX(hvac.selectedChartYear())"
              [attr.x2]="getX(hvac.selectedChartYear())"
              [attr.y1]="padTop"
              [attr.y2]="padTop + plotH"
              class="lifecycle-guide"
              stroke-width="1.2"
              stroke-dasharray="4 3"
            />

            <!-- Series Polylines -->
            <g *ngFor="let s of visibleSeries(); trackBy: trackBySeriesKey">
              <polyline
                [attr.points]="getPolylinePoints(s)"
                fill="none"
                [attr.stroke]="hvac.isDark() ? s.strokeDark : s.strokeLight"
                [attr.stroke-width]="s.key === 'chp' ? '3' : '2.2'"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <!-- Active Year Highlight Dot -->
              <circle
                [attr.cx]="getX(hvac.selectedChartYear())"
                [attr.cy]="getY(s.points[hvac.selectedChartYear()].cumulative)"
                [attr.r]="s.key === 'chp' ? 5.5 : 4.2"
                [attr.fill]="hvac.isDark() ? s.strokeDark : s.strokeLight"
                class="lifecycle-marker-ring"
                stroke-width="1.8"
                [attr.stroke]="hvac.isDark() ? '#0f172a' : '#ffffff'"
              />
            </g>

            <!-- Explicit Break-Even Crossover Marker -->
            <g *ngIf="crossoverCoord() as cx">
              <line
                [attr.x1]="cx.x"
                [attr.x2]="cx.x"
                [attr.y1]="cx.y"
                [attr.y2]="padTop + plotH"
                [attr.stroke]="hvac.isDark() ? '#34d399' : '#059669'"
                stroke-width="1"
                stroke-dasharray="2 3"
                opacity="0.7"
              />
              <circle
                [attr.cx]="cx.x"
                [attr.cy]="cx.y"
                r="8"
                fill="none"
                [attr.stroke]="hvac.isDark() ? '#34d399' : '#059669'"
                stroke-width="2"
                opacity="0.45"
              />
              <circle
                [attr.cx]="cx.x"
                [attr.cy]="cx.y"
                r="4.5"
                [attr.fill]="hvac.isDark() ? '#34d399' : '#059669'"
                [attr.stroke]="hvac.isDark() ? '#0f172a' : '#ffffff'"
                stroke-width="1.5"
              />
              <rect
                [attr.x]="cx.labelBoxX"
                [attr.y]="cx.labelBoxY"
                width="106"
                height="20"
                rx="5"
                [attr.fill]="hvac.isDark() ? '#064e3b' : '#ecfdf5'"
                [attr.stroke]="hvac.isDark() ? '#10b981' : '#6ee7b7'"
                stroke-width="1"
              />
              <text
                [attr.x]="cx.labelBoxX + 53"
                [attr.y]="cx.labelBoxY + 13.5"
                text-anchor="middle"
                font-size="10"
                font-weight="700"
                class="font-mono"
                [attr.fill]="hvac.isDark() ? '#6ee7b7' : '#047857'"
              >
                {{ cx.label }}
              </text>
            </g>

            <!-- Interactive Column Hit Areas for Hover & Click -->
            <rect
              *ngFor="let year of years"
              [attr.x]="getColumnX(year)"
              [attr.y]="padTop"
              [attr.width]="getColumnWidth(year)"
              [attr.height]="plotH"
              fill="transparent"
              class="cursor-pointer"
              (mouseenter)="hvac.setSelectedChartYear(year)"
              (click)="hvac.setSelectedChartYear(year)"
            />
          </svg>
        </div>
      </div>

      <!-- Year Scrubber + Inline Readout Strip -->
      <div
        class="px-6 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3"
      >
        <div class="flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            for="lifecycleYearSlider"
            class="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
          >
            Year Scrubber:
            <span class="font-mono font-bold text-slate-900 dark:text-white ml-1 tabular-nums">
              Year {{ hvac.selectedChartYear() }}
            </span>
          </label>
          <input
            id="lifecycleYearSlider"
            type="range"
            min="0"
            max="10"
            step="1"
            [value]="hvac.selectedChartYear()"
            (input)="onYearInput($event)"
            style="--slider-accent: #059669"
            class="hvac-slider flex-1 max-w-sm bg-slate-200 dark:bg-slate-700 cursor-pointer"
            aria-label="Inspect cumulative cost at year 0 through 10"
          />
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            *ngFor="let s of hvac.tenYearSeries(); trackBy: trackBySeriesKey"
            [ngClass]="
              isSeriesHidden(s.key)
                ? 'opacity-40'
                : s.key === 'chp'
                  ? 'border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
            "
            class="rounded-lg border p-3 space-y-1 transition-opacity"
          >
            <div class="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span class="w-2 h-2 rounded-full shrink-0" [ngClass]="s.dotClass"></span>
              <span class="truncate">{{ s.shortLabel }}</span>
            </div>
            <div class="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {{ hvac.formatCurrency(s.points[hvac.selectedChartYear()].cumulative, 0) }}
            </div>
            <div class="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {{ hvac.formatCurrency(s.upfrontCost, 0) }} upfront ·
              {{ hvac.formatCurrency(s.annualFuel, 0) }}/yr fuel ·
              {{ hvac.formatCurrency(s.annualMaintenance, 0) }}/yr maint
            </div>
          </div>
        </div>
      </div>

      <!-- Collapsible Upfront & Maintenance Assumptions Editor -->
      <div
        *ngIf="assumptionsOpen()"
        class="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white">
              Editable Upfront Cost &amp; Annual Maintenance Baselines
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Engineering estimates include
              <span class="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                +{{ hvac.formatCurrency(hvac.activeAddonCapitalCost(), 0) }}
              </span>
              in enabled CHP add-on hardware (DHW coil, pool exchanger, or dryer loop).
            </p>
          </div>
          <button
            *ngIf="hvac.hasCustomLifecycle()"
            type="button"
            (click)="hvac.resetLifecycleDefaults()"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <app-icon name="rotate-ccw" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Reset Defaults</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            *ngFor="let key of hvac.lifecycleOrder"
            class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
          >
            <div class="flex items-center gap-2">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0"
                [ngClass]="hvac.defaultLifecycleProfiles[key].dotClass"
              ></span>
              <span class="text-xs font-bold text-slate-900 dark:text-white truncate">
                {{ hvac.defaultLifecycleProfiles[key].shortLabel }}
              </span>
            </div>

            <div class="space-y-1">
              <label
                [for]="'upfront-' + key"
                class="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
              >
                <ng-container *ngIf="key === 'chp'">
                  Base Upfront ({{ hvac.syncEngineSizeToCosts() && !hvac.chpUpfrontManualOverride() ? hvac.inspectedEngine().displacementL.toFixed(2) + 'L synced' : 'excl. add-ons' }})
                </ng-container>
                <ng-container *ngIf="key === 'heatpump'">
                  Upfront Installed ($) <span *ngIf="hvac.taxCredit25cEnabled()" class="text-indigo-600 dark:text-indigo-400">(-$2k 25C net)</span>
                </ng-container>
                <ng-container *ngIf="key !== 'chp' && key !== 'heatpump'">
                  Upfront Installed ($)
                </ng-container>
              </label>
              <input
                [id]="'upfront-' + key"
                type="number"
                min="0"
                max="80000"
                step="250"
                [value]="key === 'chp' ? hvac.effectiveChpBaseUpfront() : hvac.lifecycleOverrides()[key].upfrontCost"
                (input)="onLifecycleInput($event, key, 'upfrontCost')"
                class="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div class="space-y-1">
              <label
                [for]="'maint-' + key"
                class="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
              >
                Annual Maintenance ($ / yr)<span *ngIf="key === 'chp' && hvac.syncEngineSizeToCosts() && !hvac.chpMaintManualOverride()" class="text-emerald-600 dark:text-emerald-400"> (synced)</span>
              </label>
              <input
                [id]="'maint-' + key"
                type="number"
                min="0"
                max="5000"
                step="25"
                [value]="key === 'chp' ? hvac.effectiveChpAnnualMaint() : hvac.lifecycleOverrides()[key].annualMaintenance"
                (input)="onLifecycleInput($event, key, 'annualMaintenance')"
                class="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <p class="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {{ hvac.defaultLifecycleProfiles[key].note }}
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LifecycleChartComponent {
  readonly hvac = inject(HvacCalculatorService);

  readonly svgWidth = SVG_WIDTH;
  readonly svgHeight = SVG_HEIGHT;
  readonly padLeft = PAD_LEFT;
  readonly padTop = PAD_TOP;
  readonly plotH = PLOT_H;
  readonly years = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  readonly assumptionsOpen = signal<boolean>(false);
  readonly hiddenKeys = signal<Record<string, boolean>>({});

  readonly visibleSeries = computed<TenYearSeries[]>(() => {
    const hidden = this.hiddenKeys();
    return this.hvac.tenYearSeries().filter((s) => !hidden[s.key]);
  });

  readonly yDomain = computed<{ min: number; max: number; step: number }>(() => {
    const active = this.visibleSeries();
    const list = active.length ? active : this.hvac.tenYearSeries();
    let minVal = 0;
    let maxVal = 25000;
    for (const s of list) {
      for (const p of s.points) {
        if (p.cumulative < minVal) minVal = p.cumulative;
        if (p.cumulative > maxVal) maxVal = p.cumulative;
      }
    }
    const span = Math.max(10000, maxVal - minVal);
    const step = span > 80000 ? 20000 : span > 40000 ? 10000 : 5000;
    const niceMax = Math.ceil((maxVal * 1.08) / step) * step;
    const niceMin = minVal < 0 ? Math.floor(minVal / step) * step : 0;
    return { min: niceMin, max: niceMax, step };
  });

  readonly yTicks = computed<Array<{ value: number; y: number }>>(() => {
    const { min, max, step } = this.yDomain();
    const ticks: Array<{ value: number; y: number }> = [];
    for (let v = min; v <= max; v += step) {
      ticks.push({ value: v, y: this.getY(v) });
    }
    return ticks;
  });

  readonly crossoverCoord = computed<{
    x: number;
    y: number;
    label: string;
    labelBoxX: number;
    labelBoxY: number;
  } | null>(() => {
    const marker = this.hvac.crossoverMarker();
    if (marker.yearExact === null || marker.costAtCrossover === null) return null;
    if (this.isSeriesHidden('chp') || this.isSeriesHidden(marker.baselineKey)) return null;

    const x = this.getX(marker.yearExact);
    const y = this.getY(marker.costAtCrossover);
    const labelBoxX = Math.min(SVG_WIDTH - PAD_RIGHT - 108, Math.max(PAD_LEFT + 2, x - 53));
    const labelBoxY = Math.max(PAD_TOP + 2, y - 32);

    return {
      x,
      y,
      label: marker.label,
      labelBoxX,
      labelBoxY,
    };
  });

  getX(year: number): number {
    return PAD_LEFT + (year / 10) * PLOT_W;
  }

  getY(value: number): number {
    const { min, max } = this.yDomain();
    const ratio = (value - min) / Math.max(1, max - min);
    return PAD_TOP + PLOT_H - ratio * PLOT_H;
  }

  getColumnX(year: number): number {
    const colW = PLOT_W / 10;
    return year === 0 ? PAD_LEFT : this.getX(year) - colW / 2;
  }

  getColumnWidth(year: number): number {
    const colW = PLOT_W / 10;
    return year === 0 || year === 10 ? colW / 2 : colW;
  }

  getPolylinePoints(series: TenYearSeries): string {
    return series.points.map((p) => `${this.getX(p.year)},${this.getY(p.cumulative)}`).join(' ');
  }

  toggleSeries(key: LifecycleSystemKey): void {
    this.hiddenKeys.update((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  isSeriesHidden(key: LifecycleSystemKey): boolean {
    return !!this.hiddenKeys()[key];
  }

  onYearInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.setSelectedChartYear(val);
  }

  onLifecycleInput(
    event: Event,
    key: LifecycleSystemKey,
    field: 'upfrontCost' | 'annualMaintenance'
  ): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.updateLifecycleValue(key, field, val);
  }

  formatAxisDollar(value: number): string {
    if (value === 0) return '$0';
    const absK = Math.abs(value) / 1000;
    const prefix = value < 0 ? '-' : '';
    return `${prefix}$${Number.isInteger(absK) ? absK : absK.toFixed(1)}k`;
  }

  formatShortDollar(value: number): string {
    const absK = Math.abs(value) / 1000;
    const prefix = value < 0 ? '-' : '';
    return `${prefix}$${absK.toFixed(1)}k`;
  }

  trackBySeriesKey(_index: number, item: TenYearSeries): string {
    return item.key;
  }
}
