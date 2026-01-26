import { describe, expect, it } from 'vitest';
import {
  UploadOptionsNormalizedSchema,
  UploadOptionsSchema,
} from '../../src/schemas/upload-options.js';

describe('UploadOptionsSchema', () => {
  it('normalizes namespace to lowercase and trims key', () => {
    const input = { namespace: 'ABC', tenantId: 't', key: '  foo  ' };
    const parsed = UploadOptionsNormalizedSchema.parse(input);
    expect(parsed.namespace).toBe('abc');
    expect(parsed.key).toBe('foo');
  });

  it('rejects path traversal in key', () => {
    expect(() =>
      UploadOptionsSchema.parse({ namespace: 'a', tenantId: 't', key: '../etc' }),
    ).toThrow(/path traversal/i);
  });

  it('rejects invalid metadata keys', () => {
    expect(() =>
      UploadOptionsSchema.parse({ namespace: 'a', tenantId: 't', metadata: { 'bad key': 1 } }),
    ).toThrow();
  });

  it('rejects metadata exceeding size', () => {
    const big = { k: 'x'.repeat(10000) };
    expect(() =>
      UploadOptionsSchema.parse({ namespace: 'a', tenantId: 't', metadata: big }),
    ).toThrow(/exceeds 10KB/i);
  });
});
