import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  ALASKA_SILHOUETTE,
  HAWAII_ISLANDS_PATH,
  IECC_ALASKA_BANDS,
  IECC_MAINLAND_BANDS,
  US_MAINLAND_SILHOUETTE,
  US_REFERENCE_DIVIDERS,
} from '../data/climate-and-rates.data';
import { ClimateZoneId, ClimateZoneInfo, RatePreset } from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-climate-zone-map',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      id="climate"
      aria-label="US IECC climate zone selector and regional utility rate presets"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <!-- Left Column (~60%): Interactive US IECC Zone 1-8 SVG Map -->
        <div class="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div class="space-y-1">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
                <app-icon name="map-pin" iconClass="w-3.5 h-3.5"></app-icon>
                <span>IECC Climate Zone Selector</span>
              </div>
              <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Click a US Climate Zone to Auto-Scale Loads
              </h2>
            </div>
            <span class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Zones 1 (Hot) – 8 (Subarctic)
            </span>
          </div>

          <div
            class="w-full rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-3"
          >
            <svg
              viewBox="0 0 640 390"
              class="w-full h-auto select-none block"
              role="group"
              aria-label="Interactive US map divided into IECC climate zones 1 through 8"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <clipPath id="us-mainland-clip">
                  <path [attr.d]="mainlandSilhouette" />
                </clipPath>
                <clipPath id="us-alaska-clip">
                  <path [attr.d]="alaskaSilhouette" />
                </clipPath>
              </defs>

              <!-- Contiguous US IECC Bands -->
              <g clip-path="url(#us-mainland-clip)">
                <path
                  *ngFor="let band of mainlandBands; trackBy: trackByBand"
                  [attr.d]="band.path"
                  [attr.class]="'climate-zone-shape iecc-zone-' + band.zoneId"
                  [attr.opacity]="getZoneOpacity(band.zoneId)"
                  [attr.stroke]="isZoneActive(band.zoneId) ? '#ffffff' : 'rgba(255,255,255,0.45)'"
                  [attr.stroke-width]="isZoneActive(band.zoneId) ? '2' : '0.8'"
                  role="button"
                  tabindex="0"
                  [attr.aria-pressed]="isZoneActive(band.zoneId)"
                  [attr.aria-label]="getZoneAriaLabel(band.zoneId)"
                  (click)="selectZone(band.zoneId)"
                  (keydown.enter)="selectZone(band.zoneId)"
                  (keydown.space)="onSpaceSelect($event, band.zoneId)"
                  (mouseenter)="hoveredZone.set(band.zoneId)"
                  (mouseleave)="hoveredZone.set(null)"
                />

                <!-- Subtle geographic divider hints -->
                <path
                  *ngFor="let div of referenceDividers"
                  [attr.d]="div"
                  class="climate-divider pointer-events-none"
                  stroke-width="0.9"
                  stroke-dasharray="3 3"
                />
              </g>

              <!-- Outer Mainland US Silhouette Stroke -->
              <path
                [attr.d]="mainlandSilhouette"
                class="climate-outline pointer-events-none"
                stroke-width="1.6"
                stroke-linejoin="round"
              />

              <!-- Mainland Dual-Coded Zone Labels -->
              <g class="pointer-events-none">
                <text
                  *ngFor="let band of mainlandBands; trackBy: trackByBand"
                  [attr.x]="band.labelX"
                  [attr.y]="band.labelY"
                  text-anchor="middle"
                  dominant-baseline="middle"
                  font-size="11.5"
                  font-weight="700"
                  class="climate-label-text font-mono"
                >
                  Z{{ band.zoneId }}
                </text>
              </g>

              <!-- Alaska Inset Box (Zones 7 & 8) -->
              <rect x="20" y="274" width="152" height="106" rx="10" class="climate-inset-box" stroke-width="1" />
              <text x="30" y="290" font-size="9" font-weight="600" class="climate-caption-text">
                ALASKA
              </text>
              <g clip-path="url(#us-alaska-clip)">
                <path
                  *ngFor="let band of alaskaBands; trackBy: trackByBand"
                  [attr.d]="band.path"
                  [attr.class]="'climate-zone-shape iecc-zone-' + band.zoneId"
                  [attr.opacity]="getZoneOpacity(band.zoneId)"
                  [attr.stroke]="isZoneActive(band.zoneId) ? '#ffffff' : 'rgba(255,255,255,0.45)'"
                  [attr.stroke-width]="isZoneActive(band.zoneId) ? '1.8' : '0.8'"
                  role="button"
                  tabindex="0"
                  [attr.aria-pressed]="isZoneActive(band.zoneId)"
                  [attr.aria-label]="getZoneAriaLabel(band.zoneId)"
                  (click)="selectZone(band.zoneId)"
                  (keydown.enter)="selectZone(band.zoneId)"
                  (keydown.space)="onSpaceSelect($event, band.zoneId)"
                  (mouseenter)="hoveredZone.set(band.zoneId)"
                  (mouseleave)="hoveredZone.set(null)"
                />
              </g>
              <path
                [attr.d]="alaskaSilhouette"
                class="climate-outline pointer-events-none"
                stroke-width="1.2"
                stroke-linejoin="round"
              />
              <g class="pointer-events-none">
                <text
                  *ngFor="let band of alaskaBands; trackBy: trackByBand"
                  [attr.x]="band.labelX"
                  [attr.y]="band.labelY"
                  text-anchor="middle"
                  dominant-baseline="middle"
                  font-size="10"
                  font-weight="700"
                  class="climate-label-text font-mono"
                >
                  Z{{ band.zoneId }}
                </text>
              </g>

              <!-- Hawaii Inset Box (Zone 1) -->
              <rect x="180" y="324" width="76" height="56" rx="10" class="climate-inset-box" stroke-width="1" />
              <text x="190" y="339" font-size="8.5" font-weight="600" class="climate-caption-text">
                HAWAII · Z1
              </text>
              <path
                [attr.d]="hawaiiPath"
                class="climate-zone-shape iecc-zone-1"
                [attr.opacity]="getZoneOpacity(1)"
                [attr.stroke]="isZoneActive(1) ? '#ffffff' : 'rgba(255,255,255,0.45)'"
                [attr.stroke-width]="isZoneActive(1) ? '1.6' : '0.8'"
                role="button"
                tabindex="0"
                [attr.aria-pressed]="isZoneActive(1)"
                [attr.aria-label]="getZoneAriaLabel(1)"
                (click)="selectZone(1)"
                (keydown.enter)="selectZone(1)"
                (keydown.space)="onSpaceSelect($event, 1)"
                (mouseenter)="hoveredZone.set(1)"
                (mouseleave)="hoveredZone.set(null)"
              />

              <!-- Compact thermal scale caption bottom-right -->
              <text x="614" y="355" text-anchor="end" font-size="9.5" class="climate-caption-text">
                Simplified IECC climate zone boundaries (HDD65 / CDD50)
              </text>
              <text x="614" y="370" text-anchor="end" font-size="9" class="climate-caption-text">
                Click any zone band or button below to recalculate loads
              </text>
            </svg>
          </div>

          <!-- Synchronized Zone 1–8 Selector Strip (Dual-Coded) -->
          <div
            class="grid grid-cols-4 sm:grid-cols-8 gap-1.5"
            role="group"
            aria-label="Climate zone buttons"
          >
            <button
              *ngFor="let zone of hvac.climateZones; trackBy: trackByZoneId"
              type="button"
              (click)="selectZone(zone.id)"
              [attr.aria-pressed]="hvac.selectedZoneId() === zone.id"
              [ngClass]="
                hvac.selectedZoneId() === zone.id
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
              "
              class="flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <span class="flex items-center gap-1 text-[11px] font-mono font-bold">
                <span
                  class="w-2 h-2 rounded-full shrink-0"
                  [ngStyle]="{
                    'background-color': hvac.isDark() ? zone.swatchHexDark : zone.swatchHexLight
                  }"
                ></span>
                {{ zone.id }}
              </span>
              <span class="text-[10px] leading-tight truncate max-w-full opacity-85">
                {{ zone.name }}
              </span>
            </button>
          </div>
        </div>

        <!-- Right Column (~40%): Active Zone Degree Days + Auto Loads + EIA Rate Presets -->
        <div
          class="lg:col-span-5 p-5 sm:p-6 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/35 flex flex-col justify-between gap-5"
        >
          <!-- Active Zone Profile -->
          <div class="space-y-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span
                  class="w-2.5 h-2.5 rounded-full shrink-0"
                  [ngStyle]="{
                    'background-color': hvac.isDark()
                      ? hvac.activeZone().swatchHexDark
                      : hvac.activeZone().swatchHexLight
                  }"
                ></span>
                <span class="font-semibold text-slate-700 dark:text-slate-200">
                  IECC {{ hvac.activeZone().shortLabel }} · {{ hvac.activeZone().name }}
                </span>
                <span aria-hidden="true">·</span>
                <span class="truncate">{{ hvac.activeZone().moistureNote }}</span>
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {{ hvac.activeZone().summary }}
              </p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                Representative cities: {{ hvac.activeZone().cities }}
              </p>
            </div>

            <!-- Degree Days KPI Pair -->
            <div
              class="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800"
            >
              <div class="space-y-0.5">
                <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Heating Degree Days
                </div>
                <div class="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {{ hvac.activeZone().hdd65.toLocaleString() }}
                </div>
                <div class="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                  HDD65 → {{ hvac.activeZone().defaultWinterTherms }} winter thm
                </div>
              </div>

              <div class="space-y-0.5">
                <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Cooling Degree Days
                </div>
                <div class="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {{ hvac.activeZone().cdd50.toLocaleString() }}
                </div>
                <div class="text-[11px] font-mono text-sky-700 dark:text-sky-400 tabular-nums">
                  CDD50 → {{ hvac.activeZone().defaultSummerTherms }} summer thm
                </div>
              </div>
            </div>

            <!-- Load Sync Status -->
            <div class="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span *ngIf="!hvac.loadIsCustom(); else customLoadNote">
                Active slider auto-set from {{ hvac.activeZone().shortLabel }} ({{ hvac.therms() }} thm)
              </span>
              <ng-template #customLoadNote>
                <span class="text-amber-700 dark:text-amber-400 font-medium">
                  Custom slider override ({{ hvac.therms() }} thm)
                </span>
              </ng-template>
              <button
                *ngIf="hvac.loadIsCustom()"
                type="button"
                (click)="hvac.resetLoadToZone()"
                class="font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Reset to Zone {{ hvac.activeZone().id }}
              </button>
            </div>
          </div>

          <!-- Regional EIA Utility Rate Presets -->
          <div class="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Regional Utility Rate Preset
              </span>
              <span class="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                \${{ hvac.gasRate().toFixed(2) }}/thm · \${{ hvac.electricRate().toFixed(3) }}/kWh
              </span>
            </div>

            <div class="grid grid-cols-2 gap-1.5" role="group" aria-label="EIA regional utility rate presets">
              <button
                *ngFor="let preset of hvac.ratePresets; trackBy: trackByPresetId"
                type="button"
                (click)="hvac.applyRatePreset(preset.id)"
                [attr.aria-pressed]="hvac.activePresetId() === preset.id"
                [title]="preset.states + ' — ' + preset.note"
                [ngClass]="
                  hvac.activePresetId() === preset.id
                    ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500/60'
                "
                class="px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer"
              >
                <div class="flex items-center justify-between gap-1">
                  <span class="text-xs font-semibold truncate">{{ preset.name }}</span>
                  <span
                    class="text-[10px] font-mono tabular-nums shrink-0"
                    [ngClass]="
                      hvac.activePresetId() === preset.id
                        ? 'opacity-95'
                        : 'text-slate-500 dark:text-slate-400'
                    "
                  >
                    {{ (preset.electricRate * 100).toFixed(1) }}¢
                  </span>
                </div>
                <div
                  class="text-[10px] font-mono tabular-nums truncate"
                  [ngClass]="
                    hvac.activePresetId() === preset.id
                      ? 'opacity-90'
                      : 'text-slate-500 dark:text-slate-400'
                  "
                >
                  \${{ preset.gasRate.toFixed(2) }}/thm gas
                </div>
              </button>
            </div>

            <p class="text-[11px] text-slate-500 dark:text-slate-400">
              <span *ngIf="hvac.activePreset() as preset; else customRateHint">
                {{ preset.states }} · {{ preset.note }}
              </span>
              <ng-template #customRateHint>
                Custom rates active — edit anytime in Utility Rates above.
              </ng-template>
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ClimateZoneMapComponent {
  readonly hvac = inject(HvacCalculatorService);
  readonly hoveredZone = signal<ClimateZoneId | null>(null);

  readonly mainlandSilhouette = US_MAINLAND_SILHOUETTE;
  readonly alaskaSilhouette = ALASKA_SILHOUETTE;
  readonly mainlandBands = IECC_MAINLAND_BANDS;
  readonly alaskaBands = IECC_ALASKA_BANDS;
  readonly hawaiiPath = HAWAII_ISLANDS_PATH;
  readonly referenceDividers = US_REFERENCE_DIVIDERS;

  selectZone(zoneId: ClimateZoneId): void {
    this.hvac.selectClimateZone(zoneId);
  }

  onSpaceSelect(event: Event, zoneId: ClimateZoneId): void {
    event.preventDefault();
    this.selectZone(zoneId);
  }

  isZoneActive(zoneId: ClimateZoneId): boolean {
    return this.hvac.selectedZoneId() === zoneId;
  }

  getZoneOpacity(zoneId: ClimateZoneId): string {
    if (this.hvac.selectedZoneId() === zoneId) return '1';
    if (this.hoveredZone() === zoneId) return '0.9';
    return '0.72';
  }

  getZoneAriaLabel(zoneId: ClimateZoneId): string {
    const zone = this.hvac.climateZones.find((z) => z.id === zoneId);
    if (!zone) return `Select IECC Zone ${zoneId}`;
    return `Select IECC Zone ${zone.id} ${zone.name}, ${zone.hdd65} heating degree days, ${zone.cdd50} cooling degree days`;
  }

  trackByBand(index: number, band: { zoneId: ClimateZoneId }): string {
    return `${band.zoneId}-${index}`;
  }

  trackByZoneId(_index: number, zone: ClimateZoneInfo): number {
    return zone.id;
  }

  trackByPresetId(_index: number, preset: RatePreset): string {
    return preset.id;
  }
}
