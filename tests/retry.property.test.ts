import fc from 'fast-check';
import { calculateDelay } from '../src/retry.js';

describe('Retry properties (fast-check)', () => {
  it('calculateDelay is monotonic up to maxDelay (no jitter)', async () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 6 }), // attempt small
        fc.integer({ min: 10, max: 1000 }), // initialDelay
        fc.integer({ min: 10, max: 10000 }), // maxDelay
        fc.integer({ min: 2, max: 4 }), // multiplier
        (attempt, initialDelay, maxDelay, multiplier) => {
          const d1 = calculateDelay(attempt, initialDelay, maxDelay, multiplier, false);
          const d2 = calculateDelay(attempt + 1, initialDelay, maxDelay, multiplier, false);
          // Both should respect maxDelay and be monotonic
          return d2 >= d1 && d1 <= maxDelay && d2 <= maxDelay;
        },
      ),
      { numRuns: 200 },
    );
  });
});
