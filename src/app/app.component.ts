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
import { LifecycleChartComponent } from './components/lifecycle-chart.component';
import { ProductBriefingComponent } from './components/product-briefing.component';
import { SchematicDiagramComponent } from './components/schematic-diagram.component';
import { SummaryCardsComponent } from './components/summary-cards.component';
import { ToastComponent } from './components/toast.component';
import { TradeoffsSectionComponent } from './components/tradeoffs-section.component';
import { AuthGateService } from './services/auth-gate.service';
import { HvacCalculatorService } from './services/hvac-calculator.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    AuthGateComponent,
    HeaderComponent,
    ControlToolbarComponent,
    HeroBannerComponent,
    ClimateZoneMapComponent,
    SummaryCardsComponent,
    SchematicDiagramComponent,
    LifecycleChartComponent,
    EngineOptimizerComponent,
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
          <app-schematic-diagram></app-schematic-diagram>
          <app-lifecycle-chart></app-lifecycle-chart>
          <app-engine-optimizer></app-engine-optimizer>
          <app-comparison-table></app-comparison-table>
          <app-tradeoffs-section></app-tradeoffs-section>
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
}
