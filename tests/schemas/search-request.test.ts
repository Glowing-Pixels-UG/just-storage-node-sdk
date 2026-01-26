import { describe, expect, it } from 'vitest';
import { SearchRequestSchema } from '../../src/schemas/search-request.js';

describe('SearchRequestSchema', () => {
  it('validates basic search request', () => {
    const input = { namespace: 'ns', tenantId: 't', query: 'foo' };
    const parsed = SearchRequestSchema.parse(input);
    expect(parsed.namespace).toBe('ns');
  });

  it('rejects invalid size range', () => {
    expect(() =>
      SearchRequestSchema.parse({
        namespace: 'ns',
        tenantId: 't',
        sizeRange: { min: 100, max: 10 },
      }),
    ).toThrow(/sizeRange.min cannot be greater/);
  });
});
