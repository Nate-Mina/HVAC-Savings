import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ComputedHvacSystem } from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-comparison-table',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      id="comparison"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
    >
      <div
        class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {{ hvac.activeDataset().tableTitle }}
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Cost per therm (100,000 BTU), seasonal fuel spend, installed capital, maintenance, and 10-year cumulative total.
          </p>
        </div>

        <button
          type="button"
          (click)="hvac.copySummary()"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <app-icon name="copy" iconClass="w-3.5 h-3.5"></app-icon>
          <span>Copy Summary</span>
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              <th class="py-3.5 px-6 whitespace-nowrap">HVAC System</th>
              <th class="py-3.5 px-6 whitespace-nowrap">Energy Source</th>
              <th class="py-3.5 px-6 whitespace-nowrap">Effective Efficiency</th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap">Cost / Therm</th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap tabular-nums">
                {{ hvac.activeDataset().seasonName }} ({{ hvac.therms() }} Thm)
              </th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap">vs. Gas-Engine</th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap">Upfront</th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap">Maint. / Yr</th>
              <th class="py-3.5 px-5 text-right whitespace-nowrap">10-Yr Total</th>
              <th class="py-3.5 px-6">Practicality &amp; Trade-offs</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <tr
              *ngFor="let sys of hvac.computedSystems(); trackBy: trackBySystemId"
              [ngClass]="
                sys.highlight
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
              "
              class="transition-colors"
            >
              <td class="py-4 px-6">
                <div class="font-semibold text-slate-900 dark:text-white">
                  {{ sys.name }}
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {{ sys.subtitle }}
                </div>
              </td>

              <td class="py-4 px-6 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {{ sys.source }}
              </td>

              <td class="py-4 px-6 whitespace-nowrap">
                <span
                  [ngClass]="
                    sys.highlight
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : 'font-medium text-slate-700 dark:text-slate-200'
                  "
                >
                  {{ sys.efficiency }}
                </span>
              </td>

              <td
                class="py-4 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap"
                [ngClass]="
                  sys.costPerTherm < 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-200'
                "
              >
                {{ hvac.formatCurrency(sys.costPerTherm, 2) }}
              </td>

              <td
                class="py-4 px-5 text-right font-mono font-bold text-base tabular-nums whitespace-nowrap"
                [ngClass]="
                  sys.highlight || sys.isCredit
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-white'
                "
              >
                <ng-container *ngIf="sys.isCredit; else costCell">
                  {{ hvac.formatCurrency(-sys.seasonTotal, 0) }}
                  <span class="font-sans text-xs font-semibold">credit</span>
                </ng-container>
                <ng-template #costCell>
                  {{ hvac.formatCurrency(sys.seasonTotal, 0) }}
                </ng-template>
              </td>

              <td class="py-4 px-5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                <span
                  *ngIf="sys.highlight"
                  class="font-sans font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  Baseline
                </span>
                <span
                  *ngIf="!sys.highlight && sys.costDeltaVsChp > 0"
                  class="font-semibold text-rose-700 dark:text-rose-400"
                >
                  +{{ hvac.formatCurrency(sys.costDeltaVsChp, 0) }} more
                </span>
                <span
                  *ngIf="!sys.highlight && sys.costDeltaVsChp < 0"
                  class="font-semibold text-sky-700 dark:text-sky-400"
                >
                  -{{ hvac.formatCurrency(-sys.costDeltaVsChp, 0) }} less
                </span>
                <span
                  *ngIf="!sys.highlight && sys.costDeltaVsChp === 0"
                  class="text-slate-500 dark:text-slate-400"
                >
                  $0
                </span>
              </td>

              <td class="py-4 px-5 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {{ hvac.formatCurrency(sys.upfrontCost, 0) }}
              </td>

              <td class="py-4 px-5 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {{ hvac.formatCurrency(sys.annualMaintenance, 0) }}
              </td>

              <td
                class="py-4 px-5 text-right font-mono font-semibold text-sm tabular-nums whitespace-nowrap"
                [ngClass]="
                  sys.highlight
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-800 dark:text-slate-100'
                "
              >
                {{ hvac.formatCurrency(sys.tenYearTotal, 0) }}
              </td>

              <td class="py-4 px-6 text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                {{ sys.tradeoff }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class ComparisonTableComponent {
  readonly hvac = inject(HvacCalculatorService);

  trackBySystemId(_index: number, item: ComputedHvacSystem): string {
    return item.id;
  }
}
