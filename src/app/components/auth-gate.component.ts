import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AuthGateService } from '../services/auth-gate.service';
import { HvacCalculatorService } from '../services/hvac-calculator.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-auth-gate',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div
      class="min-h-screen flex flex-col justify-between bg-[#F7F8FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 px-4 py-6 transition-colors duration-200"
    >
      <!-- Minimal Top Strip -->
      <div class="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <span class="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Home HVAC Economics
        </span>

        <button
          type="button"
          (click)="hvac.toggleTheme()"
          [attr.aria-label]="hvac.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
          class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <app-icon [name]="hvac.isDark() ? 'sun' : 'moon'" iconClass="w-4 h-4"></app-icon>
        </button>
      </div>

      <!-- Centered Access Card -->
      <main class="flex-1 flex items-center justify-center py-10">
        <section
          aria-label="Password access"
          class="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <!-- Configured: Strict single-password unlock prompt -->
          <div *ngIf="auth.isConfigured(); else notConfigured" class="space-y-6">
            <div class="space-y-2">
              <div
                class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center"
              >
                <app-icon name="lock" iconClass="w-5 h-5"></app-icon>
              </div>
              <h1 class="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white pt-1">
                Password Required
              </h1>
              <p class="text-sm text-slate-500 dark:text-slate-400">
                Enter the access password to view the HVAC cost calculator and product briefing.
              </p>
            </div>

            <form (submit)="onUnlock($event)" class="space-y-4">
              <div class="space-y-1.5">
                <label
                  for="gatePasswordInput"
                  class="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div class="relative">
                  <input
                    id="gatePasswordInput"
                    [type]="showPassword() ? 'text' : 'password'"
                    autocomplete="current-password"
                    [value]="passwordInput()"
                    (input)="onPasswordChange($event)"
                    placeholder="Enter password"
                    autofocus
                    class="w-full pl-3.5 pr-10 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    (click)="showPassword.set(!showPassword())"
                    [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" iconClass="w-4 h-4"></app-icon>
                  </button>
                </div>
              </div>

              <p
                *ngIf="auth.errorMessage() as err"
                role="alert"
                class="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {{ err }}
              </p>

              <button
                type="submit"
                [disabled]="auth.isChecking() || !passwordInput()"
                class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <app-icon name="unlock" iconClass="w-4 h-4"></app-icon>
                <span>{{ auth.isChecking() ? 'Checking...' : 'Unlock Page' }}</span>
              </button>
            </form>
          </div>

          <!-- Secret not injected in this build: Fail closed with zero bypass -->
          <ng-template #notConfigured>
            <div class="space-y-4">
              <div
                class="w-10 h-10 rounded-xl bg-amber-500/12 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 inline-flex items-center justify-center"
              >
                <app-icon name="lock" iconClass="w-5 h-5"></app-icon>
              </div>
              <div class="space-y-1.5">
                <h1 class="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Access Locked
                </h1>
                <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  This site only unlocks with the password stored in the
                  <code class="font-mono text-xs px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">VITE_ACCESS_PASSWORD_HASH</code>
                  secret. That secret is not present in this build.
                </p>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Verify the secret name is <code class="font-mono">VITE_ACCESS_PASSWORD_HASH</code>
                in your environment or GitHub repository Secrets, then redeploy.
              </p>
            </div>
          </ng-template>
        </section>
      </main>

      <footer class="text-center text-xs text-slate-400 dark:text-slate-500">
        Access protected via configured SHA-256 verification.
      </footer>
    </div>
  `,
})
export class AuthGateComponent {
  readonly auth = inject(AuthGateService);
  readonly hvac = inject(HvacCalculatorService);

  readonly passwordInput = signal<string>('');
  readonly showPassword = signal<boolean>(false);

  onPasswordChange(event: Event): void {
    this.passwordInput.set((event.target as HTMLInputElement).value);
    this.auth.clearError();
  }

  async onUnlock(event: Event): Promise<void> {
    event.preventDefault();
    const ok = await this.auth.unlock(this.passwordInput());
    if (ok) {
      this.passwordInput.set('');
    }
  }
}
