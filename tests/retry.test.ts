import { describe, expect, it } from 'vitest';
import { NetworkError, NotFoundError, TooManyRequestsError } from '../src/errors.js';
import { RetryHandler } from '../src/retry.js';

describe('RetryHandler', () => {
  describe('execute', () => {
    it('should succeed on first attempt', async () => {
      const handler = new RetryHandler({ maxRetries: 3 });
      const result = await handler.execute(async () => 'success');
      expect(result).toBe('success');
    });

    it('should retry on retryable errors', async () => {
      const handler = new RetryHandler({ maxRetries: 2, initialDelay: 10 });
      let attempts = 0;

      const result = await handler.execute(async () => {
        attempts++;
        if (attempts < 3) {
          throw new NetworkError('Connection failed');
        }
        return 'success';
      });

      expect(result).toBe('success');
      expect(attempts).toBe(3);
    });

    it('should not retry on non-retryable errors', async () => {
      const handler = new RetryHandler({ maxRetries: 3 });
      let attempts = 0;

      await expect(async () => {
        await handler.execute(async () => {
          attempts++;
          throw new NotFoundError('Not found');
        });
      }).rejects.toThrow(NotFoundError);

      expect(attempts).toBe(1);
    });

    it('should respect Retry-After header', async () => {
      const handler = new RetryHandler({ maxRetries: 1, initialDelay: 10 });
      const startTime = Date.now();
      let attempts = 0;

      const result = await handler.execute(async () => {
        attempts++;
        if (attempts === 1) {
          throw new TooManyRequestsError('Rate limited', 500); // 500ms retry after
        }
        return 'success';
      });

      const elapsed = Date.now() - startTime;
      expect(result).toBe('success');
      expect(elapsed).toBeGreaterThanOrEqual(500);
    });

    it('should throw after max retries', async () => {
      const handler = new RetryHandler({ maxRetries: 2, initialDelay: 10 });
      let attempts = 0;

      await expect(async () => {
        await handler.execute(async () => {
          attempts++;
          throw new NetworkError('Persistent failure');
        });
      }).rejects.toThrow(NetworkError);

      expect(attempts).toBe(3); // Initial + 2 retries
    });

    it('should apply exponential backoff', async () => {
      const handler = new RetryHandler({
        maxRetries: 3,
        initialDelay: 100,
        backoffMultiplier: 2,
        jitter: false, // Disable jitter for predictable testing
      });

      const delays: number[] = [];
      let attempts = 0;
      let lastTime = Date.now();

      try {
        await handler.execute(async () => {
          attempts++;
          if (attempts > 1) {
            delays.push(Date.now() - lastTime);
          }
          lastTime = Date.now();
          throw new NetworkError('Test error');
        });
      } catch {
        // Expected
      }

      expect(delays[0]).toBeGreaterThanOrEqual(100); // First retry: 100ms
      expect(delays[1]).toBeGreaterThanOrEqual(200); // Second retry: 200ms
      expect(delays[2]).toBeGreaterThanOrEqual(400); // Third retry: 400ms
    });

    it('should respect abort signal', async () => {
      const handler = new RetryHandler({ maxRetries: 3, initialDelay: 100 });
      const controller = new AbortController();

      setTimeout(() => controller.abort(), 50);

      await expect(async () => {
        await handler.execute(async () => {
          throw new NetworkError('Test error');
        }, controller.signal);
      }).rejects.toThrow('Operation aborted');
    });
  });

  describe('wrap', () => {
    it('should wrap function with retry logic', async () => {
      const handler = new RetryHandler({ maxRetries: 2, initialDelay: 10 });
      let attempts = 0;

      const fn = handler.wrap(async (value: string) => {
        attempts++;
        if (attempts < 2) {
          throw new NetworkError('Retry me');
        }
        return value.toUpperCase();
      });

      const result = await fn('hello');
      expect(result).toBe('HELLO');
      expect(attempts).toBe(2);
    });
  });

  describe('custom retry logic', () => {
    it('should use custom shouldRetry function', async () => {
      const handler = new RetryHandler({
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (error, attempt) => {
          // Only retry NetworkError and only up to 2 attempts
          return error instanceof NetworkError && attempt < 2;
        },
      });

      let attempts = 0;

      await expect(async () => {
        await handler.execute(async () => {
          attempts++;
          throw new NetworkError('Custom retry logic');
        });
      }).rejects.toThrow(NetworkError);

      expect(attempts).toBe(3); // Initial + 2 retries (custom limit)
    });
  });
});
