import { HttpError } from "@/lib/http-error";

interface AttemptRecord {
  failures: number;
  lockedUntil: number | null;
  lastFailureAt: number;
}

export interface LoginRateLimiterOptions {
  maxFailures?: number;
  lockoutMs?: number;
  maxTrackedKeys?: number;
  now?: () => number;
}

export const DEFAULT_MAX_FAILURES = 5;
export const DEFAULT_LOCKOUT_MS = 15 * 60 * 1000;
const DEFAULT_MAX_TRACKED_KEYS = 1000;

export function throwLoginLockoutError(lockedUntil: number, currentTime: number): never {
  const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntil - currentTime) / 1000));
  throw new HttpError(
    429,
    "TOO_MANY_ATTEMPTS",
    "Too many failed login attempts. Please try again later.",
    {
      details: { retryAfterSeconds },
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

export class LoginRateLimiter {
  private readonly records = new Map<string, AttemptRecord>();
  private readonly maxFailures: number;
  private readonly lockoutMs: number;
  private readonly maxTrackedKeys: number;
  private readonly now: () => number;

  constructor(options: LoginRateLimiterOptions = {}) {
    this.maxFailures = options.maxFailures ?? DEFAULT_MAX_FAILURES;
    this.lockoutMs = options.lockoutMs ?? DEFAULT_LOCKOUT_MS;
    this.maxTrackedKeys = options.maxTrackedKeys ?? DEFAULT_MAX_TRACKED_KEYS;
    this.now = options.now ?? (() => Date.now());
  }

  assertAllowed(key: string): void {
    const currentTime = this.now();
    const record = this.records.get(key);
    if (!record || record.lockedUntil === null) {
      return;
    }

    if (currentTime >= record.lockedUntil) {
      this.records.delete(key);
      return;
    }

    throwLoginLockoutError(record.lockedUntil, currentTime);
  }

  recordFailure(key: string): { failures: number; locked: boolean } {
    const currentTime = this.now();
    if (!this.records.has(key)) {
      this.pruneIfNeeded(currentTime);
    }

    const existing = this.records.get(key);
    const activeFailures =
      existing &&
      ((existing.lockedUntil !== null && currentTime < existing.lockedUntil) ||
        (existing.lockedUntil === null && currentTime - existing.lastFailureAt < this.lockoutMs))
        ? existing.failures
        : 0;
    const nextFailures = activeFailures + 1;
    const locked = nextFailures >= this.maxFailures;

    this.records.set(key, {
      failures: nextFailures,
      lockedUntil: locked ? currentTime + this.lockoutMs : null,
      lastFailureAt: currentTime,
    });

    return { failures: nextFailures, locked };
  }

  reset(key: string): void {
    this.records.delete(key);
  }

  private pruneIfNeeded(currentTime: number): void {
    // Bound in-memory tracking so distributed credential-stuffing probes cannot exhaust RAM.
    if (this.records.size < this.maxTrackedKeys) {
      return;
    }
    for (const [trackedKey, record] of this.records.entries()) {
      const expiredLock = record.lockedUntil !== null && currentTime >= record.lockedUntil;
      const staleFailure = record.lockedUntil === null && currentTime - record.lastFailureAt >= this.lockoutMs;
      if (expiredLock || staleFailure) {
        this.records.delete(trackedKey);
      }
    }

    // Evict oldest active entries FIFO if capacity remains full under flood conditions.
    while (this.records.size >= this.maxTrackedKeys) {
      const oldestKey = this.records.keys().next().value;
      if (oldestKey === undefined) break;
      this.records.delete(oldestKey);
    }
  }
}
