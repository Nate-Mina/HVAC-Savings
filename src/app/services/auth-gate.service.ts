import { Injectable, computed, signal } from '@angular/core';

const LOCAL_HASH_KEY = 'hvac-access-hash';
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
  private readonly envHash = getEnvPasswordHash();

  readonly configuredHash = signal<string>(this.loadInitialHash());
  readonly isUnlocked = signal<boolean>(this.readSessionUnlock());
  readonly isChecking = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly pendingSetupHash = signal<string | null>(null);

  readonly sourceMode = computed<'env' | 'local' | 'unset'>(() => {
    if (this.envHash) return 'env';
    if (this.configuredHash()) return 'local';
    return 'unset';
  });

  private loadInitialHash(): string {
    if (this.envHash) return this.envHash;
    if (typeof localStorage === 'undefined') return '';
    try {
      return (localStorage.getItem(LOCAL_HASH_KEY) ?? '').trim().toLowerCase();
    } catch {
      return '';
    }
  }

  private sessionKey(hash: string): string {
    return `${UNLOCK_KEY_PREFIX}${hash.slice(0, 12)}`;
  }

  private readSessionUnlock(): boolean {
    const hash = this.loadInitialHash();
    if (!hash || typeof sessionStorage === 'undefined') return false;
    try {
      return sessionStorage.getItem(this.sessionKey(hash)) === '1';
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
    const expected = this.configuredHash();
    if (!expected) {
      this.errorMessage.set('No password is configured yet.');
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
      if (!constantTimeEqual(actual, expected)) {
        this.errorMessage.set('Incorrect password. Please try again.');
        return false;
      }

      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(this.sessionKey(expected), '1');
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

  async setLocalPassword(password: string, confirmPassword: string): Promise<boolean> {
    if (password.length < 4) {
      this.errorMessage.set('Choose a password of at least 4 characters.');
      return false;
    }
    if (password !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return false;
    }

    this.isChecking.set(true);
    this.errorMessage.set(null);

    try {
      const hash = await this.sha256Hex(password);
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_HASH_KEY, hash);
        } catch {
          // Ignore storage restrictions
        }
      }
      this.configuredHash.set(hash);
      this.pendingSetupHash.set(hash);
      return true;
    } catch {
      this.errorMessage.set('Unable to hash password in this browser.');
      return false;
    } finally {
      this.isChecking.set(false);
    }
  }

  finishSetupAndEnter(): void {
    const hash = this.configuredHash();
    if (hash && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(this.sessionKey(hash), '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    this.pendingSetupHash.set(null);
    this.isUnlocked.set(true);
  }

  lock(): void {
    const hash = this.configuredHash();
    if (hash && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.removeItem(this.sessionKey(hash));
      } catch {
        // Ignore storage restrictions
      }
    }
    this.pendingSetupHash.set(null);
    this.errorMessage.set(null);
    this.isUnlocked.set(false);
  }

  clearError(): void {
    this.errorMessage.set(null);
  }
}
