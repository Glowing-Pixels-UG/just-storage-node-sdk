import { describe, expect, it } from 'vitest';
import { ListOptionsNormalizedSchema, ListOptionsSchema } from '../../src/schemas/list-options.js';

describe('ListOptionsSchema', () => {
  it('normalizes namespace to lowercase and sets defaults', () => {
    const input = { namespace: 'ABC', tenantId: 't' };
    const parsed = ListOptionsNormalizedSchema.parse(input);
    expect(parsed.namespace).toBe('abc');
    expect(parsed.limit).toBe(50);
    expect(parsed.offset).toBe(0);
  });

  it('flags large offset as issue', () => {
    const input = { namespace: 'a', tenantId: 't', limit: 10, offset: 20000 };
    const result = ListOptionsSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = result.error.toString();
      expect(msg).toContain('Large offset');
    }
  });
});
