import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AppTab } from '../models/hvac.models';
import { AuthGateService } from '../services/auth-gate.service';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

interface SectionLink {
  label: string;
  sectionId: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <header
      class="sticky top-0 z-30 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <!-- Zone 1: Single-line Brand Wordmark -->
        <button
          type="button"
          (click)="switchTab('calculator')"
          class="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
        >
          Home HVAC Economics
        </button>

        <!-- Zone 2: Top Tabs & Section Links -->
        <nav
          aria-label="Primary navigation"
          class="flex items-center gap-4 sm:gap-6 text-sm font-medium overflow-x-auto"
        >
          <button
            type="button"
            (click)="switchTab('calculator')"
            [attr.aria-current]="hvac.activeTab() === 'calculator' ? 'page' : null"
            [ngClass]="
              hvac.activeTab() === 'calculator'
                ? 'text-slate-900 dark:text-white border-emerald-600 dark:border-emerald-400 font-semibold'
                : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
            "
            class="hidden sm:inline-flex items-center h-16 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Calculator
          </button>

          <button
            *ngFor="let link of sectionLinks"
            type="button"
            (click)="hvac.navigateToSection(link.sectionId)"
            class="hidden lg:inline-flex items-center h-16 border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {{ link.label }}
          </button>

          <button
            type="button"
            (click)="switchTab('briefing')"
            [attr.aria-current]="hvac.activeTab() === 'briefing' ? 'page' : null"
            [ngClass]="
              hvac.activeTab() === 'briefing'
                ? 'text-slate-900 dark:text-white border-emerald-600 dark:border-emerald-400 font-semibold'
                : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
            "
            class="inline-flex items-center h-16 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Product Briefing
          </button>
        </nav>

        <!-- Zone 3: Lock + Theme switch + primary action -->
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            (click)="auth.lock()"
            aria-label="Lock page"
            title="Lock page"
            class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <app-icon name="lock" iconClass="w-4 h-4"></app-icon>
          </button>

          <button
            type="button"
            (click)="hvac.toggleTheme()"
            [attr.aria-label]="hvac.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
            class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <app-icon [name]="hvac.isDark() ? 'sun' : 'moon'" iconClass="w-4 h-4"></app-icon>
          </button>

          <button
            type="button"
            (click)="hvac.copyActiveContent()"
            class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <app-icon name="copy" iconClass="w-3.5 h-3.5"></app-icon>
            <span>{{ hvac.activeTab() === 'briefing' ? 'Copy Briefing' : 'Copy Summary' }}</span>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  readonly hvac = inject(HvacCalculatorService);
  readonly auth = inject(AuthGateService);

  readonly sectionLinks: SectionLink[] = [
    { label: 'Climate', sectionId: 'climate' },
    { label: 'Schematic', sectionId: 'schematic' },
    { label: 'Lifecycle', sectionId: 'lifecycle' },
    { label: 'Engine Size', sectionId: 'sizing' },
    { label: 'Compare & CO2', sectionId: 'compare' },
  ];

  switchTab(tab: AppTab): void {
    this.hvac.setActiveTab(tab);
  }
}
