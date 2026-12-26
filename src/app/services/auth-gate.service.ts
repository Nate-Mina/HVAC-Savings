import { Injectable, computed, signal } from '@angular/core';

const LEGACY_LOCAL_HASH_KEY = 'hvac-access-hash';
const UNLOCK_KEY_PREFIX = 'hvac-unlocked-';

function getEnvPasswordHash(): string {
  const raw = import.meta.env.VITE_ACCESS_PASSWORD_HASH;
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

@Injectable({ providedIn: 'root' })
export class AuthGateService {
  readonly configuredHash = getEnvPasswordHash();
  readonly isConfigured = computed<boolean>(() => /^[0-9a-f]{64}$/.test(this.configuredHash));
  readonly isUnlocked = signal<boolean>(this.readSessionUnlock());
  readonly isChecking = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    // Purge any previously stored browser-local password hash so only the secret-configured password works.
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(LEGACY_LOCAL_HASH_KEY);
      } catch {
        // Ignore storage restrictions in sandboxed iframes
      }
    }
  }

  private sessionKey(): string {
    return `${UNLOCK_KEY_PREFIX}${this.configuredHash.slice(0, 12)}`;
  }

  private readSessionUnlock(): boolean {
    if (!/^[0-9a-f]{64}$/.test(this.configuredHash) || typeof sessionStorage === 'undefined') {
      return false;
    }
    try {
      return sessionStorage.getItem(this.sessionKey()) === '1';
    } catch {
      return false;
    }
  }

  private async sha256Hex(value: string): Promise<string> {
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      throw new Error('Secure Web Crypto API is unavailable in this browser context.');
    }
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async unlock(password: string): Promise<boolean> {
    if (!this.isConfigured()) {
      this.errorMessage.set('Access password secret is not configured in this build.');
      return false;
    }
    if (!password) {
      this.errorMessage.set('Enter the password to continue.');
      return false;
    }

    this.isChecking.set(true);
    this.errorMessage.set(null);

    try {
      const actual = await this.sha256Hex(password);
      if (!constantTimeEqual(actual, this.configuredHash)) {
        this.errorMessage.set('Incorrect password. Please try again.');
        return false;
      }

      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(this.sessionKey(), '1');
        } catch {
          // Ignore storage restrictions in sandboxed iframes
        }
      }
      this.isUnlocked.set(true);
      return true;
    } catch {
      this.errorMessage.set('Unable to verify password in this browser.');
      return false;
    } finally {
      this.isChecking.set(false);
    }
  }

  lock(): void {
    if (typeof sessionStorage !== 'undefined' && this.configuredHash) {
      try {
        sessionStorage.removeItem(this.sessionKey());
      } catch {
        // Ignore storage restrictions
      }
    }
    this.errorMessage.set(null);
    this.isUnlocked.set(false);
  }

  clearError(): void {
    this.errorMessage.set(null);
  }
}
