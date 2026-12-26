import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { EngineeringPoint } from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-tradeoffs-section',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      id="tradeoffs"
      aria-label="Engineering advantages and trade-offs"
      class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch scroll-mt-24"
    >
      <!-- Advantages -->
      <article
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 flex flex-col"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-lg bg-emerald-600/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center shrink-0"
          >
            <app-icon name="check-circle" iconClass="w-5 h-5"></app-icon>
          </div>
          <h3 class="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
            {{ hvac.activeDataset().prosTitle }}
          </h3>
        </div>

        <ul class="space-y-3.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li
            *ngFor="let item of hvac.activePros(); let idx = index; trackBy: trackByLead"
            class="flex items-start gap-3"
          >
            <span class="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums shrink-0">
              0{{ idx + 1 }}
            </span>
            <span>
              <strong class="font-semibold text-slate-900 dark:text-white">{{ item.lead }}:</strong>
              {{ item.body }}
            </span>
          </li>
        </ul>
      </article>

      <!-- Practical Engineering Trade-offs -->
      <article
        class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 flex flex-col"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-lg bg-amber-500/12 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 inline-flex items-center justify-center shrink-0"
          >
            <app-icon name="alert-triangle" iconClass="w-5 h-5"></app-icon>
          </div>
          <h3 class="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
            {{ hvac.activeDataset().consTitle }}
          </h3>
        </div>

        <ul class="space-y-3.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li
            *ngFor="let item of hvac.activeDataset().cons; let idx = index; trackBy: trackByLead"
            class="flex items-start gap-3"
          >
            <span class="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 mt-0.5 tabular-nums shrink-0">
              0{{ idx + 1 }}
            </span>
            <span>
              <strong class="font-semibold text-slate-900 dark:text-white">{{ item.lead }}:</strong>
              {{ item.body }}
            </span>
          </li>
        </ul>
      </article>
    </section>
  `,
})
export class TradeoffsSectionComponent {
  readonly hvac = inject(HvacCalculatorService);

  trackByLead(_index: number, item: EngineeringPoint): string {
    return item.lead;
  }
}
