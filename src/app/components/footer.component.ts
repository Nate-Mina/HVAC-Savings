import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { HvacCalculatorService } from '../services/hvac-calculator.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <footer
      class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-6 mt-12"
    >
      <div
        class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400"
      >
        <p>1 Therm = 100,000 BTU (~100 cu. ft. of natural gas).</p>
        <p class="font-mono tabular-nums">
          Active rates: \${{ hvac.gasRate().toFixed(2) }}/therm gas · \${{
            hvac.electricRate().toFixed(3)
          }}/kWh electricity
        </p>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly hvac = inject(HvacCalculatorService);
}
