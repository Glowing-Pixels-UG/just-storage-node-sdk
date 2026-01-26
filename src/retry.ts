import { JustStorageError, ServiceUnavailableError, TooManyRequestsError } from './errors.js';
import type { RetryConfig } from './types.js';

/**
 * Default retry configuration.
 */
const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
  maxRetries: 3,
  initialDelay: 100,
  maxDelay: 10000,
  backoffMultiplier: 2,
  jitter: true,
  shouldRetry: defaultShouldRetry,
};

/**
 * Default retry condition - only retry network errors and 5xx/429.
 */
function defaultShouldRetry(error: Error, _attempt: number): boolean {
  if (!(error instanceof JustStorageError)) {
    return false;
  }

  return error.retryable;
}

/**
 * Calculate retry delay with exponential backoff and optional jitter.
 */
export function calculateDelay(
  attempt: number,
  initialDelay: number,
  maxDelay: number,
  multiplier: number,
  jitter: boolean,
): number {
  const exponentialDelay = Math.min(initialDelay * Math.pow(multiplier, attempt), maxDelay);

  if (!jitter) {
    // Round up to avoid timer truncation artifacts that make tests flaky
    return Math.ceil(exponentialDelay);
  }

  // Add jitter: randomize between 50% and 100% of calculated delay
  return Math.floor(exponentialDelay * (0.5 + Math.random() * 0.5));
}

/**
 * Sleep for specified milliseconds.
 */
/**
 * Sleep for at least the specified number of milliseconds.
 * Uses repeated scheduling to protect against timer truncation on some Node versions
 * (observed flaky behavior in Node 24 where setTimeout may resolve slightly early).
 */
function sleep(ms: number): Promise<void> {
  const start = Date.now();
  return new Promise((resolve) => {
    const once = (): void => {
      const elapsed = Date.now() - start;
      if (elapsed >= ms) return resolve();
      // Schedule remaining time, but don't trust a single timer; repeat until satisfied
      const remaining = ms - elapsed;
      setTimeout(once, remaining);
    };
    setTimeout(once, ms);
  });
}

/**
 * Retry wrapper for async operations.
 * Implements exponential backoff with jitter and respects Retry-After headers.
 */
export class RetryHandler {
  private readonly config: Required<RetryConfig>;

  constructor(config: RetryConfig = {}) {
    this.config = { ...DEFAULT_RETRY_CONFIG, ...config };
  }

  /**
   * Execute an operation with retry logic.
   */
  public async execute<T>(operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    let lastError: Error | undefined;
    let attempt = 0;

    while (attempt <= this.config.maxRetries) {
      // Check for abort signal
      if (signal?.aborted) {
        throw new Error('Operation aborted');
      }

      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        // Check if we should retry
        if (attempt >= this.config.maxRetries) {
          throw error;
        }

        if (!this.config.shouldRetry(lastError, attempt)) {
          throw error;
        }

        // Calculate delay
        let delay = calculateDelay(
          attempt,
          this.config.initialDelay,
          this.config.maxDelay,
          this.config.backoffMultiplier,
          this.config.jitter,
        );

        // Respect Retry-After header if present
        if (lastError instanceof TooManyRequestsError && lastError.retryAfter) {
          delay = Math.max(delay, lastError.retryAfter);
        } else if (lastError instanceof ServiceUnavailableError && lastError.retryAfter) {
          delay = Math.max(delay, lastError.retryAfter);
        }

        // Wait before retrying
        await sleep(delay);
        attempt++;
      }
    }

    // Should never reach here, but TypeScript needs this
    throw lastError ?? new Error('Retry exhausted');
  }

  /**
   * Wrap an async function with retry logic.
   */
  public wrap<TArgs extends unknown[], TResult>(
    fn: (...args: TArgs) => Promise<TResult>,
  ): (...args: TArgs) => Promise<TResult> {
    return async (...args: TArgs): Promise<TResult> => {
      return this.execute(() => fn(...args));
    };
  }
}

/**
 * Helper to determine if an operation is idempotent and safe to retry.
 * GET, HEAD, DELETE are naturally idempotent.
 * PUT/POST require idempotency keys or conditional headers.
 */
export function isIdempotentMethod(method: string): boolean {
  const upperMethod = method.toUpperCase();
  return upperMethod === 'GET' || upperMethod === 'HEAD' || upperMethod === 'DELETE';
}

/**
 * Determine if a PUT/POST operation is safe to retry based on headers.
 */
export function hasSafetyMechanism(headers: Record<string, string>): boolean {
  return !!(
    headers['if-match'] ||
    headers['if-none-match'] ||
    headers['idempotency-key'] ||
    headers['x-idempotency-key']
  );
}
