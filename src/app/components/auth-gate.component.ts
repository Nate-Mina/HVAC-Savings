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
          <!-- State 1: Password hash created — show optional GitHub secret hash before entering -->
          <div *ngIf="auth.pendingSetupHash() as generatedHash" class="space-y-5">
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center shrink-0"
              >
                <app-icon name="check-circle" iconClass="w-5 h-5"></app-icon>
              </div>
              <div>
                <h1 class="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Password Enabled
                </h1>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Saved as a SHA-256 hash in this browser.
                </p>
              </div>
            </div>

            <div class="space-y-2">
              <label
                for="generatedHashOut"
                class="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Optional: SHA-256 hash for GitHub secret <code class="font-mono">VITE_ACCESS_PASSWORD_HASH</code>
              </label>
              <textarea
                id="generatedHashOut"
                readonly
                rows="2"
                [value]="generatedHash"
                class="w-full px-3 py-2 rounded-lg text-xs font-mono break-all bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                (click)="copyHash(generatedHash)"
                class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <app-icon [name]="hashCopied() ? 'check' : 'copy'" iconClass="w-3.5 h-3.5"></app-icon>
                <span>{{ hashCopied() ? 'Hash Copied' : 'Copy Hash' }}</span>
              </button>
              <button
                type="button"
                (click)="auth.finishSetupAndEnter()"
                class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Enter Site</span>
                <app-icon name="arrow-right" iconClass="w-3.5 h-3.5"></app-icon>
              </button>
            </div>
          </div>

          <!-- State 2: Locked — prompt for existing password -->
          <div *ngIf="!auth.pendingSetupHash() && auth.configuredHash()" class="space-y-6">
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

          <!-- State 3: First-Time Setup — no password hash set yet -->
          <div *ngIf="!auth.pendingSetupHash() && !auth.configuredHash()" class="space-y-6">
            <div class="space-y-2">
              <div
                class="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center"
              >
                <app-icon name="lock" iconClass="w-5 h-5"></app-icon>
              </div>
              <h1 class="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white pt-1">
                Set an Access Password
              </h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                No password is configured yet. Create one now to lock this browser, then copy its
                SHA-256 hash into GitHub Actions secrets to require it for all visitors.
              </p>
            </div>

            <form (submit)="onSetup($event)" class="space-y-4">
              <div class="space-y-1.5">
                <label
                  for="setupPasswordInput"
                  class="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  New password
                </label>
                <input
                  id="setupPasswordInput"
                  [type]="showPassword() ? 'text' : 'password'"
                  autocomplete="new-password"
                  [value]="passwordInput()"
                  (input)="onPasswordChange($event)"
                  placeholder="At least 4 characters"
                  class="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div class="space-y-1.5">
                <label
                  for="confirmPasswordInput"
                  class="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPasswordInput"
                  [type]="showPassword() ? 'text' : 'password'"
                  autocomplete="new-password"
                  [value]="confirmInput()"
                  (input)="onConfirmChange($event)"
                  placeholder="Re-enter password"
                  class="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <label class="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  [checked]="showPassword()"
                  (change)="showPassword.set(!showPassword())"
                  class="rounded border-slate-300 accent-emerald-600"
                />
                <span>Show passwords</span>
              </label>

              <p
                *ngIf="auth.errorMessage() as err"
                role="alert"
                class="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {{ err }}
              </p>

              <button
                type="submit"
                [disabled]="auth.isChecking()"
                class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <app-icon name="lock" iconClass="w-4 h-4"></app-icon>
                <span>{{ auth.isChecking() ? 'Saving...' : 'Enable Password Gate' }}</span>
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer class="text-center text-xs text-slate-400 dark:text-slate-500">
        Access protected via client-side SHA-256 verification.
      </footer>
    </div>
  `,
})
export class AuthGateComponent {
  readonly auth = inject(AuthGateService);
  readonly hvac = inject(HvacCalculatorService);

  readonly passwordInput = signal<string>('');
  readonly confirmInput = signal<string>('');
  readonly showPassword = signal<boolean>(false);
  readonly hashCopied = signal<boolean>(false);

  onPasswordChange(event: Event): void {
    this.passwordInput.set((event.target as HTMLInputElement).value);
    this.auth.clearError();
  }

  onConfirmChange(event: Event): void {
    this.confirmInput.set((event.target as HTMLInputElement).value);
    this.auth.clearError();
  }

  async onUnlock(event: Event): Promise<void> {
    event.preventDefault();
    const ok = await this.auth.unlock(this.passwordInput());
    if (ok) {
      this.passwordInput.set('');
    }
  }

  async onSetup(event: Event): Promise<void> {
    event.preventDefault();
    const ok = await this.auth.setLocalPassword(this.passwordInput(), this.confirmInput());
    if (ok) {
      this.passwordInput.set('');
      this.confirmInput.set('');
    }
  }

  async copyHash(hash: string): Promise<void> {
    let ok = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(hash);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      const textarea = document.createElement('textarea');
      textarea.value = hash;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(textarea);
    }
    if (ok) {
      this.hashCopied.set(true);
      setTimeout(() => this.hashCopied.set(false), 2500);
    }
  }
}
