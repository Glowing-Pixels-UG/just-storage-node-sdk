import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../src/checksum.js';

describe('sha256Hex', () => {
  it('computes correct hash for buffer', () => {
    const buf = new Uint8Array([1, 2, 3, 4]);
    const hex = sha256Hex(buf);
    // Known value computed externally
    expect(hex).toBe('9f64a747e1b97f131fabb6b447296c9b6f0201e79fb3c5356e6c77e89b6a806a');
  });
});
