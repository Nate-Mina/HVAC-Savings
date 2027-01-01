import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { HvacCalculatorService } from '../services/hvac-calculator.service';

@Component({
  selector: 'app-hero-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section
      class="bg-slate-900 dark:bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 lg:p-10 text-white"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <!-- Left Copy Column -->
        <div class="lg:col-span-8 space-y-4">
          <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300">
            <span [ngClass]="kickerColorClass()">
              {{ hvac.activeDataset().heroKicker }}
            </span>
            <span aria-hidden="true" class="text-slate-600">·</span>
            <span class="text-slate-300">
              IECC {{ hvac.activeZone().shortLabel }} ({{ hvac.homeSqFt().toLocaleString() }} sq ft)
            </span>
            <ng-container *ngIf="hvac.syncEngineSizeToCosts()">
              <span aria-hidden="true" class="text-slate-600">·</span>
              <span class="font-mono text-emerald-300">
                {{ hvac.inspectedEngine().displacementL.toFixed(2) }} L Engine
              </span>
            </ng-container>
            <ng-container *ngIf="hvac.touEnabled()">
              <span aria-hidden="true" class="text-slate-600">·</span>
              <span class="text-amber-300">
                TOU {{ hvac.touPeakMultiplier().toFixed(2) }}x
              </span>
            </ng-container>
            <ng-container *ngIf="hvac.dryerLoopEnabled()">
              <span aria-hidden="true" class="text-slate-600">·</span>
              <span class="text-amber-300">Hybrid Dryer Loop</span>
            </ng-container>
          </div>

          <h1
            class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-[1.15] text-white"
          >
            {{ hvac.activeDataset().heroTitle }}
          </h1>

          <p class="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
            {{ hvac.activeDataset().heroBody
            }}<span class="text-white font-semibold">{{
              hvac.activeDataset().heroHighlightPhrase
            }}</span>.
            <span *ngIf="hvac.dryerLoopEnabled()" class="text-amber-200/95">
              An exhaust-boosted 145–155°F hot water tank feeds a sealed hydronic air coil inside
              the clothes dryer, delivering fast cycles anytime without placing hot exhaust pipes
              near dryer lint.
            </span>
          </p>
        </div>

        <!-- Right Dominant Metric Column -->
        <div
          class="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-700/80 pt-6 lg:pt-0 lg:pl-8 space-y-2"
        >
          <div class="text-xs font-medium text-slate-400">
            {{ hvac.activeDataset().savingsEyebrow
            }}<span *ngIf="hvac.dryerLoopEnabled()"> + Dryer</span>
          </div>

          <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span
              class="font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight"
              [ngClass]="hvac.heroSavings().accentClass"
            >
              {{ hvac.heroSavings().headlineValue }}
            </span>
            <span class="text-xs text-slate-300">
              {{ hvac.heroSavings().primaryRef }}
            </span>
          </div>

          <p class="text-xs text-slate-400 leading-relaxed tabular-nums">
            {{ hvac.heroSavings().secondaryDetail }}
          </p>

          <div class="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span class="text-slate-400">
              Est. Payback ({{ hvac.paybackSummary().baselineLabel }})
            </span>
            <span
              class="font-mono font-bold"
              [ngClass]="
                hvac.paybackSummary().yearsExact !== null
                  ? 'text-emerald-400'
                  : 'text-amber-300'
              "
            >
              {{ hvac.paybackSummary().displayLabel }}
            </span>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HeroBannerComponent {
  readonly hvac = inject(HvacCalculatorService);

  kickerColorClass(): string {
    if (this.hvac.season() === 'winter') return 'text-emerald-400';
    return this.hvac.summerSink() === 'pool' ? 'text-cyan-300' : 'text-sky-300';
  }
}
