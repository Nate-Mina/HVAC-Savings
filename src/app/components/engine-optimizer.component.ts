import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  ENGINE_MAX_LITERS,
  ENGINE_MIN_LITERS,
} from '../data/engine-sizing.data';
import {
  EngineBenchmarkEvaluated,
  EnginePoint,
  EnginePresetMode,
} from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

const SVG_W = 860;
const SVG_H = 315;
const PAD_L = 56;
const PAD_R = 26;
const PAD_T = 28;
const PAD_B = 50;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

const LOG_MIN = Math.log(ENGINE_MIN_LITERS);
const LOG_MAX = Math.log(ENGINE_MAX_LITERS);

@Component({
  selector: 'app-engine-optimizer',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      id="sizing"
      aria-label="Engine size and longevity optimizer"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
    >
      <!-- Header -->
      <div
        class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <app-icon name="gauge" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Multi-Objective Optimization</span>
          </div>
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Optimal Engine Size: Efficiency vs. Longevity
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            Sweeping 0.15 L lawnmower blocks up to 14.0 L tractor-trailer diesels for IECC
            {{ hvac.activeZone().shortLabel }} ({{ opt().homePeakKw.toFixed(1) }} kW peak home load).
          </p>
        </div>

        <!-- Preset Goal Switcher -->
        <div
          class="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 self-start lg:self-auto"
          role="group"
          aria-label="Optimization priority presets"
        >
          <button
            *ngFor="let p of presetModes"
            type="button"
            (click)="hvac.setEnginePresetMode(p.id)"
            [attr.aria-pressed]="hvac.enginePresetMode() === p.id"
            [ngClass]="
              hvac.enginePresetMode() === p.id
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            "
            class="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {{ p.label }}
          </button>
        </div>
      </div>

      <!-- Weighting Control Bar -->
      <div
        class="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <label
            for="engineWeightSlider"
            class="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            Goal Balance:
          </label>
          <div class="flex items-center gap-3 flex-1 max-w-md">
            <span class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              Efficiency {{ efficiencyPctLabel() }}%
            </span>
            <input
              id="engineWeightSlider"
              type="range"
              min="0"
              max="100"
              step="5"
              [value]="Math.round(hvac.engineLongevityWeight() * 100)"
              (input)="onWeightInput($event)"
              style="--slider-accent: #0284c7"
              class="hvac-slider flex-1 bg-slate-200 dark:bg-slate-700 cursor-pointer"
              aria-label="Adjust optimization balance between efficiency and longevity"
            />
            <span class="text-[11px] font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">
              Longevity {{ longevityPctLabel() }}%
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            (click)="hvac.toggleSyncEngineSizeToCosts()"
            [attr.aria-pressed]="hvac.syncEngineSizeToCosts()"
            [ngClass]="
              hvac.syncEngineSizeToCosts()
                ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:border-emerald-500 dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            "
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Sync Size to Costs &amp; Payback: {{ hvac.syncEngineSizeToCosts() ? 'On' : 'Off' }}</span>
          </button>

          <button
            type="button"
            (click)="hvac.toggleEngineCapexPenalty()"
            [attr.aria-pressed]="hvac.engineIncludeCapexPenalty()"
            [ngClass]="
              hvac.engineIncludeCapexPenalty()
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            "
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Size Cost Penalty: {{ hvac.engineIncludeCapexPenalty() ? 'On' : 'Off' }}</span>
          </button>
        </div>
      </div>

      <!-- Optimal Recommendation Summary Strip -->
      <div
        class="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800"
      >
        <div class="lg:col-span-6 p-5 sm:p-6 space-y-1.5">
          <div class="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Recommended Optimal Engine
          </div>
          <div class="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {{ opt().optimum.displacementL.toFixed(2) }} L
            <span class="font-sans text-sm sm:text-base font-medium text-slate-500 dark:text-slate-400 ml-1">
              · {{ opt().optimum.classLabel }}
            </span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ opt().recommendationReason }}
          </p>
        </div>

        <div class="lg:col-span-3 p-5 sm:p-6 space-y-1">
          <div class="text-xs text-slate-500 dark:text-slate-400">Combined Efficiency</div>
          <div class="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {{ opt().optimum.combinedEffPct.toFixed(1) }}%
          </div>
          <div class="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {{ opt().optimum.brakeEffPct.toFixed(1) }}% shaft · {{ opt().optimum.loadPct }}% avg load
          </div>
        </div>

        <div class="lg:col-span-3 p-5 sm:p-6 space-y-1">
          <div class="text-xs text-slate-500 dark:text-slate-400">Est. Overhaul Longevity</div>
          <div class="font-mono text-2xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
            {{ opt().optimum.serviceYears.toFixed(1) }} yrs
          </div>
          <div class="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            ~{{ opt().optimum.effectiveLifeHours.toLocaleString() }} hrs · {{ opt().optimum.operatingRpm.toLocaleString() }} RPM
          </div>
        </div>
      </div>

      <!-- Chart Legend -->
      <div class="px-6 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-200">
          <button
            type="button"
            (click)="showEfficiency.set(!showEfficiency())"
            [attr.aria-pressed]="showEfficiency()"
            [ngClass]="showEfficiency() ? '' : 'opacity-35'"
            class="inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
          >
            <span class="w-3 h-0.5 rounded bg-emerald-600 dark:bg-emerald-400 inline-block"></span>
            <span>Efficiency Score</span>
          </button>
          <button
            type="button"
            (click)="showLongevity.set(!showLongevity())"
            [attr.aria-pressed]="showLongevity()"
            [ngClass]="showLongevity() ? '' : 'opacity-35'"
            class="inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
          >
            <span class="w-3 h-0.5 rounded bg-sky-600 dark:bg-sky-400 inline-block"></span>
            <span>Longevity Score</span>
          </button>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-3 h-0.5 rounded bg-slate-900 dark:bg-amber-400 inline-block"></span>
            <span>Composite Optimum</span>
          </span>
        </div>

        <span class="text-xs text-slate-500 dark:text-slate-400">
          Logarithmic scale (0.15 L → 14.0 L) · click chart to inspect
        </span>
      </div>

      <!-- Interactive Logarithmic Optimization SVG Chart -->
      <div class="px-3 sm:px-6 py-3 overflow-x-auto">
        <div class="min-w-[660px]">
          <svg
            [attr.viewBox]="'0 0 ' + svgW + ' ' + svgH"
            class="w-full h-auto block select-none"
            role="img"
            aria-label="Optimization curve comparing engine efficiency and longevity from lawnmower 0.15 L to tractor-trailer 14.0 L"
            xmlns="http://www.w3.org/2000/svg"
          >
            <!-- Soft Near-Optimal Sweet-Spot Band -->
            <rect
              *ngIf="sweetSpotBand() as band"
              [attr.x]="band.x"
              [attr.y]="padT"
              [attr.width]="band.width"
              [attr.height]="plotH"
              class="opt-zone-band"
            />

            <!-- Horizontal Y Gridlines (0-100 Score) -->
            <g *ngFor="let val of yGrid">
              <line
                [attr.x1]="padL"
                [attr.x2]="svgW - padR"
                [attr.y1]="getY(val)"
                [attr.y2]="getY(val)"
                class="lifecycle-grid"
                [attr.stroke-dasharray]="val === 0 ? '' : '3 3'"
                stroke-width="1"
              />
              <text
                [attr.x]="padL - 8"
                [attr.y]="getY(val) + 4"
                text-anchor="end"
                font-size="10.5"
                class="lifecycle-label font-mono tabular-nums"
              >
                {{ val }}
              </text>
            </g>

            <!-- Y Axis Caption -->
            <text
              x="14"
              [attr.y]="padT + plotH / 2"
              text-anchor="middle"
              font-size="9.5"
              class="lifecycle-label"
              [attr.transform]="'rotate(-90 14 ' + (padT + plotH / 2) + ')'"
            >
              Normalized Score (0–100)
            </text>

            <!-- Vertical Benchmark Ticks & Dual-Coded Labels -->
            <g *ngFor="let b of opt().benchmarks">
              <line
                [attr.x1]="getX(b.displacementL)"
                [attr.x2]="getX(b.displacementL)"
                [attr.y1]="padT"
                [attr.y2]="padT + plotH"
                class="lifecycle-grid"
                stroke-width="0.8"
                stroke-dasharray="2 4"
                opacity="0.7"
              />
              <text
                [attr.x]="getX(b.displacementL)"
                [attr.y]="svgH - 24"
                text-anchor="middle"
                font-size="9.5"
                font-weight="600"
                class="lifecycle-label font-mono"
              >
                {{ b.displacementL }}L
              </text>
              <text
                [attr.x]="getX(b.displacementL)"
                [attr.y]="svgH - 11"
                text-anchor="middle"
                font-size="9"
                class="lifecycle-label"
              >
                {{ b.shortLabel }}
              </text>
            </g>

            <!-- Efficiency Score Curve -->
            <polyline
              *ngIf="showEfficiency()"
              [attr.points]="efficiencyPolyline()"
              fill="none"
              [attr.stroke]="hvac.isDark() ? '#34d399' : '#059669'"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Longevity Score Curve -->
            <polyline
              *ngIf="showLongevity()"
              [attr.points]="longevityPolyline()"
              fill="none"
              [attr.stroke]="hvac.isDark() ? '#38bdf8' : '#0284c7'"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Composite Objective Score Curve -->
            <polyline
              [attr.points]="compositePolyline()"
              fill="none"
              [attr.stroke]="hvac.isDark() ? '#fbbf24' : '#0f172a'"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Global Optimum Pin & Label -->
            <g>
              <line
                [attr.x1]="getX(opt().optimum.displacementL)"
                [attr.x2]="getX(opt().optimum.displacementL)"
                [attr.y1]="getY(opt().optimum.compositeScore)"
                [attr.y2]="padT + plotH"
                [attr.stroke]="hvac.isDark() ? '#34d399' : '#059669'"
                stroke-width="1.3"
                stroke-dasharray="3 3"
              />
              <circle
                [attr.cx]="getX(opt().optimum.displacementL)"
                [attr.cy]="getY(opt().optimum.compositeScore)"
                r="8.5"
                fill="none"
                [attr.stroke]="hvac.isDark() ? '#34d399' : '#059669'"
                stroke-width="2"
                opacity="0.45"
              />
              <circle
                [attr.cx]="getX(opt().optimum.displacementL)"
                [attr.cy]="getY(opt().optimum.compositeScore)"
                r="4.5"
                [attr.fill]="hvac.isDark() ? '#34d399' : '#059669'"
                [attr.stroke]="hvac.isDark() ? '#0f172a' : '#ffffff'"
                stroke-width="1.5"
              />
              <rect
                [attr.x]="optLabelBox().x"
                [attr.y]="optLabelBox().y"
                width="116"
                height="19"
                rx="5"
                [attr.fill]="hvac.isDark() ? '#064e3b' : '#ecfdf5'"
                [attr.stroke]="hvac.isDark() ? '#10b981' : '#6ee7b7'"
                stroke-width="1"
              />
              <text
                [attr.x]="optLabelBox().x + 58"
                [attr.y]="optLabelBox().y + 13"
                text-anchor="middle"
                font-size="9.5"
                font-weight="700"
                class="font-mono"
                [attr.fill]="hvac.isDark() ? '#6ee7b7' : '#047857'"
              >
                Optimum {{ opt().optimum.displacementL.toFixed(2) }} L
              </text>
            </g>

            <!-- Inspected Non-Optimal Cursor -->
            <g *ngIf="!hvac.engineFollowOptimum()">
              <line
                [attr.x1]="getX(inspected().displacementL)"
                [attr.x2]="getX(inspected().displacementL)"
                [attr.y1]="padT"
                [attr.y2]="padT + plotH"
                class="lifecycle-guide"
                stroke-width="1.4"
                stroke-dasharray="4 3"
              />
              <circle
                [attr.cx]="getX(inspected().displacementL)"
                [attr.cy]="getY(inspected().compositeScore)"
                r="5"
                [attr.fill]="hvac.isDark() ? '#fbbf24' : '#0f172a'"
                [attr.stroke]="hvac.isDark() ? '#0f172a' : '#ffffff'"
                stroke-width="1.5"
              />
            </g>

            <!-- Invisible Hit Targets Across Curve -->
            <rect
              [attr.x]="padL"
              [attr.y]="padT"
              [attr.width]="plotW"
              [attr.height]="plotH"
              fill="transparent"
              class="cursor-crosshair"
              (click)="onChartClick($event)"
            />
          </svg>
        </div>
      </div>

      <!-- Displacement Inspector Slider + Detail Cards -->
      <div class="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-3 flex-1">
            <label
              for="engineSizeSlider"
              class="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Inspect Size:
              <span class="font-mono font-bold text-slate-900 dark:text-white ml-1 tabular-nums">
                {{ inspected().displacementL.toFixed(2) }} L
              </span>
            </label>
            <input
              id="engineSizeSlider"
              type="range"
              min="0"
              max="100"
              step="1"
              [value]="inspectorSliderPos()"
              (input)="onDisplacementSlider($event)"
              style="--slider-accent: #059669"
              class="hvac-slider flex-1 max-w-md bg-slate-200 dark:bg-slate-700 cursor-pointer"
              aria-label="Inspect engine displacement from 0.15 liters to 14.0 liters"
            />
          </div>

          <button
            *ngIf="!hvac.engineFollowOptimum()"
            type="button"
            (click)="hvac.snapEngineToOptimum()"
            class="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            Snap back to optimum ({{ opt().optimum.displacementL.toFixed(2) }} L)
          </button>
        </div>

        <!-- Inspected Engine Stats Row -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-3 space-y-0.5">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Engine Class &amp; Output</div>
            <div class="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {{ inspected().ratedKw }} kW ({{ inspected().ratedHp }} hp)
            </div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {{ inspected().classLabel }} · {{ inspected().displacementCuIn }} cu in
            </div>
          </div>

          <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-3 space-y-0.5">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Efficiency &amp; Load</div>
            <div class="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {{ inspected().combinedEffPct.toFixed(1) }}% eff.
            </div>
            <div class="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {{ inspected().loadPct }}% load
              <span *ngIf="inspected().electricBackupPct > 0" class="text-rose-600 dark:text-rose-400 font-semibold">
                · {{ inspected().electricBackupPct }}% backup req.
              </span>
            </div>
          </div>

          <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-3 space-y-0.5">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Expected Longevity</div>
            <div class="font-mono text-base font-bold text-sky-700 dark:text-sky-400 tabular-nums">
              {{ inspected().serviceYears.toFixed(1) }} yrs
            </div>
            <div class="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              ~{{ inspected().effectiveLifeHours.toLocaleString() }} hrs · {{ inspected().annualRunHours.toLocaleString() }} hr/yr
            </div>
          </div>

          <div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-3 space-y-0.5">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">
              {{ hvac.syncEngineSizeToCosts() ? 'Synced CHP Cost Impact' : 'Size Status &amp; Cost' }}
            </div>
            <div
              class="text-sm font-bold truncate"
              [ngClass]="statusToneClass(inspected().statusTone)"
            >
              {{ inspected().statusLabel }}
            </div>
            <div class="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              CHP {{ hvac.formatCurrency(hvac.effectiveChpBaseUpfront(), 0) }} ·
              {{ hvac.formatCurrency(hvac.effectiveChpAnnualMaint(), 0) }}/yr ·
              {{ hvac.chpFuelMultiplier().toFixed(2) }}x fuel
            </div>
          </div>
        </div>

        <!-- Clickable Benchmark Strip (Lawnmower -> Tractor-Trailer) -->
        <div class="space-y-2 pt-2">
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Compare Reference Engine Sizes (click to inspect)
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            <button
              *ngFor="let b of opt().benchmarks; trackBy: trackByBenchmarkId"
              type="button"
              (click)="hvac.selectEngineDisplacement(b.displacementL)"
              [attr.aria-pressed]="isBenchmarkSelected(b)"
              [ngClass]="
                b.isNearestOptimum
                  ? 'border-emerald-600/80 bg-emerald-50/60 dark:bg-emerald-950/25 dark:border-emerald-500/70'
                  : isBenchmarkSelected(b)
                    ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400'
              "
              class="rounded-lg border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-1"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  {{ b.displacementL }}L
                </span>
                <span
                  *ngIf="b.isNearestOptimum"
                  class="text-[9px] font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  Best
                </span>
              </div>
              <div class="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                {{ b.shortLabel }}
              </div>
              <div class="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {{ b.point.combinedEffPct.toFixed(0) }}% · {{ b.point.serviceYears.toFixed(1) }}y
              </div>
            </button>
          </div>
        </div>

        <!-- Two Extremes Comparison Summary -->
        <div
          class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300"
        >
          <div class="space-y-1">
            <div class="font-semibold text-rose-700 dark:text-rose-400">
              Why a Lawnmower Engine (0.19 L) Falls Short
            </div>
            <p class="leading-relaxed">
              Air-cooled single-cylinder utility engines run ~3,000+ RPM with splash lubrication,
              last under {{ opt().benchmarks[0].point.serviceYears.toFixed(1) }} yrs of residential
              duty, and can't cover peak load without electric strip backup ({{ opt().benchmarks[0].point.electricBackupPct }}% deficit).
            </p>
          </div>
          <div class="space-y-1">
            <div class="font-semibold text-amber-700 dark:text-amber-400">
              Why a Tractor-Trailer Engine (13.5 L) Falls Short
            </div>
            <p class="leading-relaxed">
              Although built for 400+ hp highway longevity, running a home at ~{{ opt().benchmarks[6].point.loadPct }}%
              load causes severe friction drag, short-cycling, cylinder glazing, and
              {{ opt().benchmarks[6].point.combinedEffPct.toFixed(0) }}% effective efficiency at
              {{ hvac.formatCurrency(opt().benchmarks[6].point.engineCapex, 0) }}+ engine cost.
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class EngineOptimizerComponent {
  readonly hvac = inject(HvacCalculatorService);
  readonly Math = Math;

  readonly svgW = SVG_W;
  readonly svgH = SVG_H;
  readonly padL = PAD_L;
  readonly padT = PAD_T;
  readonly plotW = PLOT_W;
  readonly plotH = PLOT_H;
  readonly yGrid = [0, 25, 50, 75, 100];

  readonly showEfficiency = signal<boolean>(true);
  readonly showLongevity = signal<boolean>(true);

  readonly presetModes: Array<{ id: EnginePresetMode; label: string }> = [
    { id: 'efficiency', label: 'Max Efficiency' },
    { id: 'balanced', label: 'Balanced' },
    { id: 'longevity', label: 'Max Longevity' },
  ];

  readonly opt = this.hvac.engineOptimization;
  readonly inspected = this.hvac.inspectedEngine;

  readonly efficiencyPctLabel = computed(() =>
    Math.round((1 - this.hvac.engineLongevityWeight()) * 100)
  );

  readonly longevityPctLabel = computed(() =>
    Math.round(this.hvac.engineLongevityWeight() * 100)
  );

  readonly efficiencyPolyline = computed(() =>
    this.opt()
      .points.map((p) => `${this.getX(p.displacementL)},${this.getY(p.efficiencyScore)}`)
      .join(' ')
  );

  readonly longevityPolyline = computed(() =>
    this.opt()
      .points.map((p) => `${this.getX(p.displacementL)},${this.getY(p.longevityScore)}`)
      .join(' ')
  );

  readonly compositePolyline = computed(() =>
    this.opt()
      .points.map((p) => `${this.getX(p.displacementL)},${this.getY(p.compositeScore)}`)
      .join(' ')
  );

  readonly sweetSpotBand = computed<{ x: number; width: number } | null>(() => {
    const res = this.opt();
    const threshold = res.optimum.compositeScore - 6;
    const goodPts = res.points.filter((p) => p.compositeScore >= threshold);
    if (!goodPts.length) return null;
    const x1 = this.getX(goodPts[0].displacementL);
    const x2 = this.getX(goodPts[goodPts.length - 1].displacementL);
    return { x: x1, width: Math.max(8, x2 - x1) };
  });

  readonly optLabelBox = computed<{ x: number; y: number }>(() => {
    const best = this.opt().optimum;
    const x = Math.min(SVG_W - PAD_R - 118, Math.max(PAD_L + 2, this.getX(best.displacementL) - 58));
    const y = Math.max(4, this.getY(best.compositeScore) - 29);
    return { x, y };
  });

  readonly inspectorSliderPos = computed<number>(() => {
    const d = this.inspected().displacementL;
    return Math.round(((Math.log(d) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100);
  });

  getX(displacementL: number): number {
    const ratio = (Math.log(displacementL) - LOG_MIN) / (LOG_MAX - LOG_MIN);
    return PAD_L + Math.min(1, Math.max(0, ratio)) * PLOT_W;
  }

  getY(score: number): number {
    return PAD_T + PLOT_H - (Math.min(100, Math.max(0, score)) / 100) * PLOT_H;
  }

  onWeightInput(event: Event): void {
    const pct = Number((event.target as HTMLInputElement).value);
    this.hvac.setEngineLongevityWeight(pct / 100);
  }

  onDisplacementSlider(event: Event): void {
    const pct = Number((event.target as HTMLInputElement).value) / 100;
    const liters = Math.exp(LOG_MIN + pct * (LOG_MAX - LOG_MIN));
    this.hvac.selectEngineDisplacement(liters);
  }

  onChartClick(event: MouseEvent): void {
    const target = event.currentTarget as SVGRectElement;
    const svg = target.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * SVG_W;
    const ratio = Math.min(1, Math.max(0, (svgX - PAD_L) / PLOT_W));
    const liters = Math.exp(LOG_MIN + ratio * (LOG_MAX - LOG_MIN));
    this.hvac.selectEngineDisplacement(liters);
  }

  isBenchmarkSelected(b: EngineBenchmarkEvaluated): boolean {
    if (this.hvac.engineFollowOptimum()) return false;
    return Math.abs(Math.log(b.displacementL) - Math.log(this.inspected().displacementL)) < 0.14;
  }

  statusToneClass(tone: EnginePoint['statusTone']): string {
    if (tone === 'optimal') return 'text-emerald-700 dark:text-emerald-400';
    if (tone === 'undersized') return 'text-rose-700 dark:text-rose-400';
    if (tone === 'oversized') return 'text-amber-700 dark:text-amber-400';
    return 'text-sky-700 dark:text-sky-400';
  }

  trackByBenchmarkId(_index: number, item: EngineBenchmarkEvaluated): string {
    return item.id;
  }
}
