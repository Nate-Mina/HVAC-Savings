import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthGateComponent } from './components/auth-gate.component';
import { ClimateZoneMapComponent } from './components/climate-zone-map.component';
import { ComparisonTableComponent } from './components/comparison-table.component';
import { ControlToolbarComponent } from './components/control-toolbar.component';
import { EngineOptimizerComponent } from './components/engine-optimizer.component';
import { FooterComponent } from './components/footer.component';
import { HeaderComponent } from './components/header.component';
import { HeroBannerComponent } from './components/hero-banner.component';
import { IconComponent, IconName } from './components/icon.component';
import { LifecycleChartComponent } from './components/lifecycle-chart.component';
import { ProductBriefingComponent } from './components/product-briefing.component';
import { ScenarioCompareComponent } from './components/scenario-compare.component';
import { SchematicDiagramComponent } from './components/schematic-diagram.component';
import { SummaryCardsComponent } from './components/summary-cards.component';
import { ToastComponent } from './components/toast.component';
import { TradeoffsSectionComponent } from './components/tradeoffs-section.component';
import { CalculatorSubTab } from './models/hvac.models';
import { AuthGateService } from './services/auth-gate.service';
import { HvacCalculatorService } from './services/hvac-calculator.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    AuthGateComponent,
    HeaderComponent,
    IconComponent,
    ControlToolbarComponent,
    HeroBannerComponent,
    ClimateZoneMapComponent,
    SummaryCardsComponent,
    SchematicDiagramComponent,
    LifecycleChartComponent,
    EngineOptimizerComponent,
    ScenarioCompareComponent,
    ComparisonTableComponent,
    TradeoffsSectionComponent,
    ProductBriefingComponent,
    FooterComponent,
    ToastComponent,
  ],
  template: `
    <div
      *ngIf="auth.isUnlocked(); else lockedGate"
      class="min-h-screen flex flex-col justify-between bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-200"
    >
      <app-header></app-header>

      <main
        id="overview"
        class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 w-full scroll-mt-20"
      >
        <div
          *ngIf="hvac.activeTab() === 'calculator'"
          class="space-y-8 sm:space-y-10"
        >
          <app-control-toolbar></app-control-toolbar>
          <app-hero-banner></app-hero-banner>
          <app-climate-zone-map></app-climate-zone-map>
          <app-summary-cards></app-summary-cards>

          <!-- Calculator Workspace Sub-Tabs Bar -->
          <div
            class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            role="tablist"
            aria-label="Calculator analysis views"
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                *ngFor="let tab of subTabs"
                type="button"
                role="tab"
                (click)="hvac.setCalculatorSubTab(tab.id)"
                [attr.aria-selected]="hvac.calculatorSubTab() === tab.id"
                [ngClass]="
                  hvac.calculatorSubTab() === tab.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                "
                class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <app-icon [name]="tab.icon" iconClass="w-3.5 h-3.5"></app-icon>
                <span>{{ tab.label }}</span>
                <span
                  *ngIf="tab.id === 'compare' && (hvac.scenarioA() || hvac.scenarioB())"
                  class="font-mono text-[10px] opacity-80"
                >
                  ({{ (hvac.scenarioA() ? 1 : 0) + (hvac.scenarioB() ? 1 : 0) }})
                </span>
              </button>
            </div>

            <div class="flex items-center gap-2 px-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                Engine: <strong class="text-slate-800 dark:text-slate-200">{{ hvac.inspectedEngine().displacementL.toFixed(2) }} L</strong>
                {{ hvac.syncEngineSizeToCosts() ? 'synced' : 'unlinked' }}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                (click)="pinBothShortcut()"
                class="font-sans font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Pin Scenario {{ hvac.scenarioA() && !hvac.scenarioB() ? 'B' : 'A' }}
              </button>
            </div>
          </div>

          <!-- Active Sub-Tab View -->
          <div *ngIf="hvac.calculatorSubTab() === 'overview'" class="space-y-8 sm:space-y-10">
            <app-schematic-diagram></app-schematic-diagram>
            <app-comparison-table></app-comparison-table>
            <app-tradeoffs-section></app-tradeoffs-section>
          </div>

          <app-lifecycle-chart
            *ngIf="hvac.calculatorSubTab() === 'lifecycle'"
          ></app-lifecycle-chart>

          <app-engine-optimizer
            *ngIf="hvac.calculatorSubTab() === 'sizing'"
          ></app-engine-optimizer>

          <app-scenario-compare
            *ngIf="hvac.calculatorSubTab() === 'compare'"
          ></app-scenario-compare>
        </div>

        <app-product-briefing
          *ngIf="hvac.activeTab() === 'briefing'"
        ></app-product-briefing>
      </main>

      <app-footer></app-footer>
      <app-toast></app-toast>
    </div>

    <ng-template #lockedGate>
      <app-auth-gate></app-auth-gate>
    </ng-template>
  `,
})
export class AppComponent {
  readonly hvac = inject(HvacCalculatorService);
  readonly auth = inject(AuthGateService);

  readonly subTabs: Array<{ id: CalculatorSubTab; label: string; icon: IconName }> = [
    { id: 'overview', label: 'Overview & Schematic', icon: 'wind' },
    { id: 'lifecycle', label: '10-Yr Lifecycle & Payback', icon: 'trending-up' },
    { id: 'sizing', label: 'Engine Size & Longevity', icon: 'gauge' },
    { id: 'compare', label: 'A vs B Compare & Carbon', icon: 'scale' },
  ];

  pinBothShortcut(): void {
    const slot = this.hvac.scenarioA() && !this.hvac.scenarioB() ? 'B' : 'A';
    this.hvac.saveScenario(slot);
    this.hvac.setCalculatorSubTab('compare');
  }
}
