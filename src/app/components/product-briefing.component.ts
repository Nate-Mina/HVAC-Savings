import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  BriefingAddon,
  BriefingChecklistGroup,
  EfficiencyStageRow,
} from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-product-briefing',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="space-y-8 sm:space-y-10">
      <!-- Executive Product Briefing Hero -->
      <section
        class="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 lg:p-10 text-white"
      >
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-8 space-y-4">
            <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300">
              <span class="text-emerald-400">Product Briefing</span>
              <span aria-hidden="true" class="text-slate-600">·</span>
              <span>IECC {{ hvac.activeZone().shortLabel }} ({{ hvac.activeZone().name }})</span>
              <span aria-hidden="true" class="text-slate-600">·</span>
              <span>{{ activeAddonCount() }} of 3 optional add-ons active</span>
            </div>

            <h1
              class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-[1.15] text-white"
            >
              One Engine. Four Household Thermal Loads.
            </h1>

            <p class="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
              Instead of running separate electric motors and burners that throw away waste heat,
              this gas-engine heat pump recovers mechanical work, engine coolant, and flue gas in
              descending temperature tiers. Start with the core heating and cooling platform, then
              attach optional modules for domestic hot water, a swimming pool, and laundry drying.
            </p>

            <div class="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                (click)="hvac.openBriefingInCalculator()"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Open in Cost Calculator</span>
                <app-icon name="arrow-right" iconClass="w-3.5 h-3.5"></app-icon>
              </button>
              <button
                type="button"
                (click)="hvac.copyActiveContent()"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <app-icon name="copy" iconClass="w-3.5 h-3.5"></app-icon>
                <span>Copy Briefing</span>
              </button>
            </div>
          </div>

          <!-- Live Combined Performance Readout -->
          <div
            class="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-700/80 pt-6 lg:pt-0 lg:pl-8 space-y-4"
          >
            <div>
              <div class="text-xs font-medium text-slate-400">
                Combined Peak Efficiency
              </div>
              <div class="mt-1 flex items-baseline gap-2">
                <span class="font-mono text-4xl sm:text-5xl font-bold tabular-nums text-emerald-400">
                  ~{{ hvac.briefingCombinedEfficiency() }}%
                </span>
                <span class="text-xs text-slate-400">thermal eq.</span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
              <div>
                <div class="text-[11px] text-slate-400">Est. Annual Fuel Savings</div>
                <div class="font-mono text-lg font-bold tabular-nums text-white mt-0.5">
                  {{ hvac.formatCurrency(hvac.briefingAnnualSavings(), 0) }}
                </div>
              </div>
              <div>
                <div class="text-[11px] text-slate-400">
                  Payback ({{ hvac.paybackSummary().baselineLabel }})
                </div>
                <div
                  class="font-mono text-lg font-bold tabular-nums mt-0.5"
                  [ngClass]="
                    hvac.paybackSummary().yearsExact !== null
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  "
                >
                  {{ hvac.paybackSummary().displayLabel }}
                </div>
              </div>
            </div>
            <div class="text-[11px] font-mono text-slate-400 tabular-nums">
              Summer net/thm:
              <span
                [ngClass]="
                  hvac.briefingSummerNetPerTherm() < 0 ? 'text-emerald-400' : 'text-sky-300'
                "
              >
                {{ hvac.formatCurrency(hvac.briefingSummerNetPerTherm(), 2) }}
              </span>
              · {{ hvac.activePreset()?.name ?? 'Custom' }} rates
            </div>
          </div>
        </div>
      </section>

      <!-- Optional Modular Add-Ons Configurator -->
      <section aria-label="Optional add-on modules" class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div class="space-y-1">
            <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Optional Recovery Modules
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">
              Toggle add-ons below to preview how each heat sink raises combined system efficiency
              and syncs with the live calculator.
            </p>
          </div>
          <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {{ hvac.activeZone().shortLabel }} loads: {{ hvac.annualWinterTherms() }} thm winter · {{ hvac.annualSummerTherms() }} thm summer
          </span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          <article
            *ngFor="let addon of hvac.briefingAddons(); trackBy: trackByAddonId"
            [ngClass]="
              addon.enabled
                ? addon.activeBorderClass
                : 'border-slate-200 dark:border-slate-800'
            "
            class="bg-white dark:bg-slate-900 rounded-xl border p-6 flex flex-col justify-between transition-colors"
          >
            <div class="space-y-4">
              <div class="flex items-start justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span class="font-mono font-semibold" [ngClass]="addon.accentTextClass">
                      {{ addon.index }}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{{ addon.seasonScope }}</span>
                  </div>
                  <h3 class="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                    {{ addon.name }}
                  </h3>
                </div>
                <span
                  class="font-mono text-sm font-bold tabular-nums shrink-0"
                  [ngClass]="addon.enabled ? addon.accentTextClass : 'text-slate-400'"
                >
                  +{{ addon.efficiencyBoostPct }}%
                </span>
              </div>

              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {{ addon.summary }}
              </p>

              <div class="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span class="font-semibold text-slate-900 dark:text-white">How efficiency improves: </span>
                  <span class="text-slate-600 dark:text-slate-300">{{ addon.efficiencyMechanism }}</span>
                </div>
                <div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span>Operating tier</span>
                  <span class="font-mono text-slate-700 dark:text-slate-200">{{ addon.tempTier }}</span>
                </div>
                <div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span>Key hardware</span>
                  <span class="text-right text-slate-700 dark:text-slate-200">{{ addon.keyComponent }}</span>
                </div>
                <div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span>Fuel credit</span>
                  <span class="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    ~{{ hvac.formatCurrency(addon.annualCreditValue, 0) }}/yr
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span>Est. hardware add-on</span>
                  <span class="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                    +{{ hvac.formatCurrency(addon.capitalCostIncrement, 0) }}
                  </span>
                </div>
              </div>
            </div>

            <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {{ addon.safeguardNote }}
              </p>
              <button
                type="button"
                (click)="hvac.toggleBriefingAddon(addon.id)"
                [attr.aria-pressed]="addon.enabled"
                [ngClass]="
                  addon.enabled
                    ? addon.activeButtonClass
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 dark:border-slate-700'
                "
                class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap"
              >
                <app-icon
                  [name]="addon.enabled ? 'check' : 'plus'"
                  iconClass="w-3.5 h-3.5"
                ></app-icon>
                <span>{{ addon.enabled ? 'Included in Configuration' : 'Add Optional Module' }}</span>
              </button>
            </div>
          </article>
        </div>
      </section>

      <!-- Thermal Cascade Efficiency Flow Diagram -->
      <section
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div class="p-6 border-b border-slate-200 dark:border-slate-800 space-y-1">
          <div class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Energy Cascade Architecture
          </div>
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            How 100 Units of Fuel Deliver Up to {{ hvac.briefingCombinedEfficiency() }}% Combined Output
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            High-grade shaft energy drives the compressor and blower first; remaining thermal energy
            cascades sequentially into living space, hot water, pool water, and laundry air.
          </p>
        </div>

        <div class="p-4 sm:p-6 lg:p-8 bg-slate-50/70 dark:bg-slate-950/60 overflow-x-auto">
          <div class="min-w-[740px] max-w-5xl mx-auto">
            <svg
              viewBox="0 0 920 260"
              class="schematic-svg w-full h-auto select-none"
              role="img"
              aria-label="Cascading thermal efficiency diagram from 100 units of natural gas input"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <marker id="brief-arrow-emerald" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
                <marker id="brief-arrow-orange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#ea580c" />
                </marker>
                <marker id="brief-arrow-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
                </marker>
                <marker id="brief-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
              </defs>

              <!-- Node 1: Fuel Input -->
              <rect x="14" y="76" width="142" height="108" rx="12" class="svg-gas" stroke-width="1.6" />
              <text x="85" y="108" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-amber">NATURAL GAS</text>
              <text x="85" y="135" text-anchor="middle" font-size="22" font-weight="800" class="svg-text-primary">100</text>
              <text x="85" y="153" text-anchor="middle" font-size="10" class="svg-text-muted">units fuel input</text>
              <text x="85" y="170" text-anchor="middle" font-size="9" class="svg-text-secondary">1 therm = 100k BTU</text>

              <!-- Connectors from fuel to core -->
              <path d="M 156 130 H 196" stroke="#059669" stroke-width="3" class="animate-flow" marker-end="url(#brief-arrow-emerald)" />

              <!-- Node 2: Core CHP Engine -->
              <rect x="202" y="40" width="194" height="180" rx="12" fill="#1e293b" stroke="#334155" stroke-width="1.8" />
              <text x="299" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#34d399">CORE PLATFORM</text>
              <text x="299" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Gas-Engine Heat Pump</text>
              <text x="299" y="105" text-anchor="middle" font-size="9.5" fill="#cbd5e1">+ Belt-Driven Air Blower</text>
              <line x1="224" y1="120" x2="374" y2="120" stroke="#334155" stroke-width="1" />
              <text x="299" y="142" text-anchor="middle" font-size="9.8" fill="#e2e8f0">~28% shaft work → compressor</text>
              <text x="299" y="160" text-anchor="middle" font-size="9.8" fill="#fdba74">~38% coolant block heat</text>
              <text x="299" y="178" text-anchor="middle" font-size="9.8" fill="#fca5a5">~34% high-temp exhaust</text>
              <text x="299" y="203" text-anchor="middle" font-size="10.5" font-weight="700" fill="#34d399">Base: ~150% Winter Eff.</text>

              <!-- Cascade Step 1: DHW -->
              <g
                class="flow-group"
                [style.opacity]="hvac.dhwAddonEnabled() ? 1 : 0.28"
                (click)="hvac.toggleBriefingAddon('dhw')"
              >
                <path d="M 396 82 H 442" stroke="#ea580c" stroke-width="2.8" [class.animate-flow]="hvac.dhwAddonEnabled()" marker-end="url(#brief-arrow-orange)" />
                <rect x="448" y="34" width="142" height="92" rx="10" class="svg-tank" stroke-width="1.6" />
                <text x="519" y="57" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-orange">ADD-ON 01 · DHW</text>
                <text x="519" y="75" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">Hot Water Tank</text>
                <text x="519" y="92" text-anchor="middle" font-size="9.5" class="svg-text-muted">120–140°F Double-Wall</text>
                <text x="519" y="112" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-orange">
                  {{ hvac.dhwAddonEnabled() ? '+25% Combined Eff.' : 'Click to Enable' }}
                </text>
              </g>

              <!-- Cascade Step 2: Pool -->
              <g
                class="flow-group"
                [style.opacity]="hvac.summerSink() === 'pool' ? 1 : 0.28"
                (click)="hvac.toggleBriefingAddon('pool')"
              >
                <path d="M 396 178 H 442" stroke="#0891b2" stroke-width="2.8" [class.animate-flow]="hvac.summerSink() === 'pool'" marker-end="url(#brief-arrow-cyan)" />
                <rect x="448" y="136" width="142" height="92" rx="10" class="svg-pool-basin" stroke-width="1.6" />
                <text x="519" y="159" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-cyan">ADD-ON 02 · POOL</text>
                <text x="519" y="177" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">Pool Condenser</text>
                <text x="519" y="194" text-anchor="middle" font-size="9.5" class="svg-text-muted">78–84°F Titanium Coil</text>
                <text x="519" y="214" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-cyan">
                  {{ hvac.summerSink() === 'pool' ? '+120% Combined Eff.' : 'Click to Enable' }}
                </text>
              </g>

              <!-- Cascade Step 3: Dryer -->
              <g
                class="flow-group"
                [style.opacity]="hvac.dryerLoopEnabled() ? 1 : 0.28"
                (click)="hvac.toggleBriefingAddon('dryer')"
              >
                <path d="M 590 80 H 628" stroke="#d97706" stroke-width="2.8" [class.animate-flow]="hvac.dryerLoopEnabled()" marker-end="url(#brief-arrow-amber)" />
                <rect x="634" y="34" width="136" height="92" rx="10" class="svg-dryer-bg" stroke-width="1.6" />
                <text x="702" y="57" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-amber">ADD-ON 03 · DRYER</text>
                <text x="702" y="75" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">Hydronic Dryer</text>
                <text x="702" y="92" text-anchor="middle" font-size="9.5" class="svg-text-muted">145–155°F Coil Buffer</text>
                <text x="702" y="112" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-amber">
                  {{ hvac.dryerLoopEnabled() ? '+18% Year-Round' : 'Click to Enable' }}
                </text>
              </g>

              <!-- Connector into Total Output -->
              <path d="M 590 182 H 702 V 172" fill="none" stroke="#0891b2" stroke-width="2.4" [style.opacity]="hvac.summerSink() === 'pool' ? 1 : 0.28" />
              <path d="M 702 172 H 796" stroke="#059669" stroke-width="2.6" marker-end="url(#brief-arrow-emerald)" />
              <path d="M 770 80 H 796" stroke="#059669" stroke-width="2.6" marker-end="url(#brief-arrow-emerald)" />

              <!-- Final Outcome Card -->
              <rect x="802" y="56" width="104" height="148" rx="12" fill="#059669" />
              <text x="854" y="96" text-anchor="middle" font-size="9.2" font-weight="700" fill="#d1fae5">COMBINED</text>
              <text x="854" y="110" text-anchor="middle" font-size="9.2" font-weight="700" fill="#d1fae5">EFFICIENCY</text>
              <text x="854" y="144" text-anchor="middle" font-size="24" font-weight="800" fill="#ffffff">
                {{ hvac.briefingCombinedEfficiency() }}%
              </text>
              <text x="854" y="168" text-anchor="middle" font-size="9" fill="#d1fae5">
                {{ activeAddonCount() }}/3 add-ons
              </text>
            </svg>
          </div>
        </div>
      </section>

      <!-- Efficiency Progression Table -->
      <section
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div class="p-6 border-b border-slate-200 dark:border-slate-800 space-y-1">
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Stacked Efficiency &amp; Cost Progression
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            How each optional heat sink converts rejected energy into displaced utility bills.
          </p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr
                class="bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <th class="py-3.5 px-6">System Configuration</th>
                <th class="py-3.5 px-6 text-right whitespace-nowrap">Useful Units / 100 Gas</th>
                <th class="py-3.5 px-6 text-right whitespace-nowrap">Combined Efficiency</th>
                <th class="py-3.5 px-6 text-right whitespace-nowrap">Summer Net / Therm</th>
                <th class="py-3.5 px-6">Waste Heat Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              <tr
                *ngFor="let row of hvac.briefingEfficiencyStages(); trackBy: trackByStageId"
                [ngClass]="
                  row.isActiveConfig
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                "
                class="transition-colors"
              >
                <td class="py-4 px-6">
                  <div class="font-semibold text-slate-900 dark:text-white">
                    {{ row.label }}
                    <span
                      *ngIf="row.isActiveConfig"
                      class="ml-2 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                    >
                      · Selected
                    </span>
                  </div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {{ row.detail }}
                  </div>
                </td>
                <td class="py-4 px-6 text-right font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                  ~{{ row.usefulUnits }} units
                </td>
                <td
                  class="py-4 px-6 text-right font-mono font-bold tabular-nums"
                  [ngClass]="
                    row.isActiveConfig
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-white'
                  "
                >
                  {{ row.combinedEfficiency }}
                </td>
                <td
                  class="py-4 px-6 text-right font-mono font-semibold tabular-nums whitespace-nowrap"
                  [ngClass]="
                    row.summerNetPerTherm < 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-700 dark:text-slate-200'
                  "
                >
                  {{ hvac.formatCurrency(row.summerNetPerTherm, 2) }}
                </td>
                <td class="py-4 px-6 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                  {{ row.wasteRejected }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Engineering Safeguards & Ideal Deployment Grid -->
      <section aria-label="Deployment specifications" class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <article
          *ngFor="let group of hvac.briefingChecklistGroups; trackBy: trackByGroupTitle"
          class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">
            {{ group.title }}
          </h3>
          <ul class="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <li
              *ngFor="let pt of group.points; let idx = index"
              class="flex items-start gap-2.5"
            >
              <span class="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums shrink-0">
                0{{ idx + 1 }}
              </span>
              <span>
                <strong class="font-semibold text-slate-900 dark:text-white">{{ pt.lead }}:</strong>
                {{ pt.body }}
              </span>
            </li>
          </ul>
        </article>
      </section>
    </div>
  `,
})
export class ProductBriefingComponent {
  readonly hvac = inject(HvacCalculatorService);

  activeAddonCount(): number {
    return this.hvac.briefingAddons().filter((a) => a.enabled).length;
  }

  trackByAddonId(_index: number, item: BriefingAddon): string {
    return item.id;
  }

  trackByStageId(_index: number, item: EfficiencyStageRow): string {
    return item.id;
  }

  trackByGroupTitle(_index: number, item: BriefingChecklistGroup): string {
    return item.title;
  }
}
