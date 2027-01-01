import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { InsulationTier } from '../models/hvac.models';
import {
  BASE_ELECTRIC_RATE,
  BASE_GAS_RATE,
  HvacCalculatorService,
} from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-control-toolbar',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      aria-label="Simulation controls"
      class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
    >
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <!-- Left Group: Mode Switchers -->
        <div class="flex flex-wrap items-center gap-3">
          <!-- Season Segmented Switcher -->
          <div
            class="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label="Season mode"
          >
            <button
              type="button"
              (click)="hvac.setSeason('winter')"
              [attr.aria-pressed]="hvac.season() === 'winter'"
              [ngClass]="
                hvac.season() === 'winter'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <app-icon name="flame" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Winter Heating</span>
            </button>
            <button
              type="button"
              (click)="hvac.setSeason('summer')"
              [attr.aria-pressed]="hvac.season() === 'summer'"
              [ngClass]="
                hvac.season() === 'summer'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <app-icon name="snowflake" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Summer Cooling</span>
            </button>
          </div>

          <!-- Conditional Summer Condenser Heat Sink Switcher -->
          <div
            *ngIf="hvac.season() === 'summer'"
            class="inline-flex p-1 bg-sky-50 dark:bg-sky-950/50 rounded-lg border border-sky-200 dark:border-sky-800/80"
            role="group"
            aria-label="Summer condenser heat sink"
          >
            <button
              type="button"
              (click)="hvac.setSummerSink('outdoor')"
              [attr.aria-pressed]="hvac.summerSink() === 'outdoor'"
              [ngClass]="
                hvac.summerSink() === 'outdoor'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <app-icon name="wind" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Outdoor Condenser</span>
            </button>
            <button
              type="button"
              (click)="hvac.setSummerSink('pool')"
              [attr.aria-pressed]="hvac.summerSink() === 'pool'"
              [ngClass]="
                hvac.summerSink() === 'pool'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <app-icon name="waves" iconClass="w-3.5 h-3.5"></app-icon>
              <span>Swimming Pool Dump</span>
            </button>
          </div>

          <!-- Year-Round Hybrid Tank-Dryer Loop Toggle -->
          <button
            type="button"
            (click)="hvac.toggleDryerLoop()"
            [attr.aria-pressed]="hvac.dryerLoopEnabled()"
            [ngClass]="
              hvac.dryerLoopEnabled()
                ? 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500 dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
            "
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <app-icon name="shirt" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Hybrid Dryer Loop: {{ hvac.dryerLoopEnabled() ? 'On' : 'Off' }}</span>
          </button>
        </div>

        <!-- Right Group: Seasonal Load Slider + Utility Rates Toggle -->
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center gap-3 flex-1 sm:flex-initial min-w-[235px]">
            <label
              for="thermLoadSlider"
              class="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              {{ hvac.activeDataset().loadLabel }}:
              <span
                class="font-mono font-bold tabular-nums ml-1"
                [ngClass]="loadAccentClass()"
              >
                {{ hvac.therms() }}
              </span>
              Therms
              <span
                *ngIf="!hvac.loadIsCustom(); else customLoadTag"
                class="ml-1 text-[10px] text-slate-400 dark:text-slate-500"
              >
                ({{ hvac.activeZone().shortLabel }})
              </span>
              <ng-template #customLoadTag>
                <button
                  type="button"
                  (click)="hvac.resetLoadToZone()"
                  title="Snap load back to selected IECC zone and house size"
                  class="ml-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
                >
                  (Custom · Reset)
                </button>
              </ng-template>
            </label>
            <input
              id="thermLoadSlider"
              type="range"
              min="100"
              max="1800"
              step="50"
              [value]="hvac.therms()"
              (input)="onThermInput($event)"
              [ngStyle]="{ '--slider-accent': sliderHex() }"
              class="hvac-slider w-28 sm:w-36 bg-slate-200 dark:bg-slate-700 cursor-pointer"
              [attr.aria-label]="'Adjust ' + hvac.activeDataset().loadLabel + ' in Therms'"
            />
          </div>

          <button
            type="button"
            (click)="ratesOpen.set(!ratesOpen())"
            [attr.aria-expanded]="ratesOpen()"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <app-icon name="sliders" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Utility Rates</span>
            <app-icon
              name="chevron-down"
              [iconClass]="
                ratesOpen()
                  ? 'w-3.5 h-3.5 rotate-180 transition-transform'
                  : 'w-3.5 h-3.5 transition-transform'
              "
            ></app-icon>
          </button>
        </div>
      </div>

      <!-- Secondary Row: Home Size & Envelope + Tariff / Tax Incentives -->
      <div
        class="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5"
      >
        <!-- Home Size & Insulation Controls -->
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <app-icon name="home" iconClass="w-3.5 h-3.5 text-slate-400"></app-icon>
              <span>Home:</span>
              <strong class="font-mono text-slate-900 dark:text-white tabular-nums">
                {{ hvac.homeSqFt().toLocaleString() }}
              </strong>
              <span class="text-slate-400 dark:text-slate-500">sq ft</span>
            </span>
            <input
              id="homeSqFtSlider"
              type="range"
              min="1000"
              max="4500"
              step="100"
              [value]="hvac.homeSqFt()"
              (input)="onHomeSqFtInput($event)"
              style="--slider-accent: #0284c7"
              class="hvac-slider w-24 sm:w-28 bg-slate-200 dark:bg-slate-700 cursor-pointer"
              aria-label="Adjust home conditioned floor area in square feet"
            />
          </div>

          <div
            class="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label="Home insulation envelope tier"
          >
            <button
              *ngFor="let tier of hvac.insulationOrder"
              type="button"
              (click)="selectInsulation(tier)"
              [attr.aria-pressed]="hvac.insulationTier() === tier"
              [title]="hvac.insulationProfiles[tier].description"
              [ngClass]="
                hvac.insulationTier() === tier
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              "
              class="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {{ hvac.insulationProfiles[tier].shortLabel }}
            </button>
          </div>
        </div>

        <!-- Real-World Tariff & Credit Toggles (TOU + 25C Credit) -->
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="inline-flex items-center gap-1.5">
            <button
              type="button"
              (click)="hvac.toggleTouEnabled()"
              [attr.aria-pressed]="hvac.touEnabled()"
              [ngClass]="
                hvac.touEnabled()
                  ? 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500 dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
              "
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer"
            >
              <app-icon name="zap" iconClass="w-3.5 h-3.5"></app-icon>
              <span>TOU Peak Pricing: {{ hvac.touEnabled() ? hvac.touPeakMultiplier().toFixed(2) + 'x' : 'Off' }}</span>
            </button>

            <select
              *ngIf="hvac.touEnabled()"
              [value]="hvac.touPeakMultiplier()"
              (change)="onTouSelect($event)"
              aria-label="Time-of-use peak electricity multiplier"
              class="px-2 py-1.5 rounded-lg text-xs font-mono font-semibold bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="1.2">1.20x Peak</option>
              <option value="1.35">1.35x Peak</option>
              <option value="1.5">1.50x Peak</option>
              <option value="1.7">1.70x Peak</option>
            </select>
          </div>

          <button
            type="button"
            (click)="hvac.toggleTaxCredit25c()"
            [attr.aria-pressed]="hvac.taxCredit25cEnabled()"
            [ngClass]="
              hvac.taxCredit25cEnabled()
                ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-500/60'
            "
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>25C HP Tax Credit (-$2k): {{ hvac.taxCredit25cEnabled() ? 'Applied' : 'Off' }}</span>
          </button>
        </div>
      </div>

      <!-- Expandable Utility Rate Assumptions Editor -->
      <div
        *ngIf="ratesOpen()"
        class="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 max-w-xl">
          <div class="space-y-1.5">
            <label
              for="gasRateInput"
              class="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Natural Gas Rate ($ / therm)
            </label>
            <input
              id="gasRateInput"
              type="number"
              min="0.4"
              max="6"
              step="0.05"
              [value]="hvac.gasRate()"
              (input)="onGasRateInput($event)"
              class="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div class="space-y-1.5">
            <label
              for="elecRateInput"
              class="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Base Electricity Rate ($ / kWh)
              <span *ngIf="hvac.touEnabled()" class="text-amber-600 dark:text-amber-400 font-mono">
                · Eff. Summer \${{ hvac.effectiveSummerElectricRate().toFixed(3) }}/kWh
              </span>
            </label>
            <input
              id="elecRateInput"
              type="number"
              min="0.05"
              max="0.8"
              step="0.01"
              [value]="hvac.electricRate()"
              (input)="onElectricRateInput($event)"
              class="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div class="flex items-center gap-3">
          <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Preset:
            <strong class="text-slate-700 dark:text-slate-200">
              {{ hvac.activePreset()?.name ?? 'Custom' }}
            </strong>
            · Ref: \${{ baseGas.toFixed(2) }}/thm · \${{ baseElec.toFixed(3) }}/kWh
          </span>
          <button
            *ngIf="hvac.hasCustomRates()"
            type="button"
            (click)="hvac.resetRates()"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <app-icon name="rotate-ccw" iconClass="w-3.5 h-3.5"></app-icon>
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  `,
})
export class ControlToolbarComponent {
  readonly hvac = inject(HvacCalculatorService);
  readonly ratesOpen = signal<boolean>(false);
  readonly baseGas = BASE_GAS_RATE;
  readonly baseElec = BASE_ELECTRIC_RATE;

  loadAccentClass(): string {
    if (this.hvac.season() === 'winter') return 'text-emerald-700 dark:text-emerald-400';
    return this.hvac.summerSink() === 'pool'
      ? 'text-cyan-700 dark:text-cyan-400'
      : 'text-sky-700 dark:text-sky-400';
  }

  sliderHex(): string {
    if (this.hvac.season() === 'winter') return '#059669';
    return this.hvac.summerSink() === 'pool' ? '#0891b2' : '#0284c7';
  }

  onThermInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.setTherms(val);
  }

  onHomeSqFtInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.setHomeSqFt(val);
  }

  selectInsulation(tier: InsulationTier): void {
    this.hvac.setInsulationTier(tier);
  }

  onTouSelect(event: Event): void {
    const val = Number((event.target as HTMLSelectElement).value);
    this.hvac.setTouPeakMultiplier(val);
  }

  onGasRateInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.setGasRate(val);
  }

  onElectricRateInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.hvac.setElectricRate(val);
  }
}
