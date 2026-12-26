import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div
      *ngIf="hvac.toastMessage() as message"
      role="status"
      aria-live="polite"
      class="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium shadow-lg border border-slate-700/60 dark:border-slate-200"
    >
      <app-icon
        name="check"
        iconClass="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0"
      ></app-icon>
      <span>{{ message }}</span>
    </div>
  `,
})
export class ToastComponent {
  readonly hvac = inject(HvacCalculatorService);
}
