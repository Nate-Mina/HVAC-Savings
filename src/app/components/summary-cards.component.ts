import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ComputedHvacSystem } from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';

@Component({
  selector: 'app-summary-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section aria-label="System cost summary cards" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <article
          *ngFor="let sys of hvac.computedSystems(); trackBy: trackBySystemId"
          [ngClass]="
            sys.highlight
              ? 'border-emerald-600/70 dark:border-emerald-500/60 ring-1 ring-emerald-600/20'
              : 'border-slate-200 dark:border-slate-800'
          "
          class="bg-white dark:bg-slate-900 rounded-xl border p-5 flex flex-col justify-between transition-colors"
        >
          <div class="space-y-2">
            <!-- Quiet unboxed metadata line (no pill sandwiches) -->
            <div class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span
                [ngClass]="
                  sys.highlight
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'font-medium text-slate-600 dark:text-slate-300'
                "
              >
                {{ sys.verdictLabel }}
              </span>
              <span aria-hidden="true">·</span>
              <span class="truncate">{{ sys.source }}</span>
            </div>

            <h3 class="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
              {{ sys.name }}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ sys.subtitle }}
            </p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div class="flex items-baseline justify-between gap-2">
              <div
                class="font-mono text-2xl font-bold tabular-nums"
                [ngClass]="
                  sys.isCredit
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-white'
                "
              >
                <ng-container *ngIf="sys.isCredit; else positiveTotal">
                  {{ hvac.formatCurrency(-sys.seasonTotal, 0) }}
                  <span class="font-sans text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    credit
                  </span>
                </ng-container>
                <ng-template #positiveTotal>
                  {{ hvac.formatCurrency(sys.seasonTotal, 0) }}
                </ng-template>
              </div>

              <span class="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {{ hvac.formatCurrency(sys.costPerTherm, 2) }}/thm
              </span>
            </div>

            <!-- Proportional visual bar with zero-axis treatment for net credits -->
            <div class="space-y-1">
              <div
                *ngIf="!hasAnyCredit(); else divergingBar"
                class="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  class="h-full rounded-full transition-all duration-300"
                  [ngClass]="sys.barClass"
                  [ngStyle]="{ width: hvac.getBarWidthPercent(sys) + '%' }"
                ></div>
              </div>

              <ng-template #divergingBar>
                <div
                  class="relative w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center"
                >
                  <div class="absolute left-[34%] top-0 bottom-0 w-px bg-slate-400/70 dark:bg-slate-500"></div>
                  <div
                    *ngIf="sys.isCredit"
                    class="h-full bg-emerald-600 dark:bg-emerald-500 rounded-l-full absolute right-[66%] transition-all duration-300"
                    [ngStyle]="{ width: getCreditBarWidth(sys) + '%' }"
                  ></div>
                  <div
                    *ngIf="!sys.isCredit"
                    class="h-full rounded-r-full absolute left-[34%] transition-all duration-300"
                    [ngClass]="sys.barClass"
                    [ngStyle]="{ width: getCostBarWidth(sys) + '%' }"
                  ></div>
                </div>
              </ng-template>

              <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{{ sys.efficiency }}</span>
                <span class="tabular-nums">{{ hvac.therms() }} thm</span>
              </div>
            </div>

            <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Cap {{ hvac.formatCurrency(sys.upfrontCost, 0) }} · {{ hvac.formatCurrency(sys.annualMaintenance, 0) }}/yr</span>
              <span class="font-semibold text-slate-700 dark:text-slate-200">
                10yr {{ formatCompact(sys.tenYearTotal) }}
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>
  `,
})
export class SummaryCardsComponent {
  readonly hvac = inject(HvacCalculatorService);

  trackBySystemId(_index: number, item: ComputedHvacSystem): string {
    return item.id;
  }

  hasAnyCredit(): boolean {
    return this.hvac.computedSystems().some((s) => s.isCredit);
  }

  getCreditBarWidth(sys: ComputedHvacSystem): number {
    const maxCredit = Math.max(
      1,
      ...this.hvac
        .computedSystems()
        .filter((s) => s.isCredit)
        .map((s) => Math.abs(s.seasonTotal))
    );
    return Math.min(34, Math.max(6, Math.round((Math.abs(sys.seasonTotal) / maxCredit) * 32)));
  }

  getCostBarWidth(sys: ComputedHvacSystem): number {
    const maxCost = Math.max(
      1,
      ...this.hvac
        .computedSystems()
        .filter((s) => !s.isCredit)
        .map((s) => s.seasonTotal)
    );
    return Math.min(66, Math.max(4, Math.round((sys.seasonTotal / maxCost) * 64)));
  }

  formatCompact(amount: number): string {
    const absK = Math.abs(amount) / 1000;
    const prefix = amount < 0 ? '-' : '';
    return `${prefix}$${absK.toFixed(1)}k`;
  }
}
