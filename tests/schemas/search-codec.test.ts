import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SearchRequestCodec } from '../../src/schemas/index.js';

describe('SearchRequestCodec (decode)', () => {
  it('decodes wire search payload to domain', () => {
    const wire = {
      namespace: 'ns',
      tenant_id: 't',
      query: 'foo',
      key_contains: 'bar',
      limit: 10,
      offset: 0,
    };

    const domain = z.decode(SearchRequestCodec, wire);
    expect(domain).toHaveProperty('tenantId', 't');
    expect(domain).toHaveProperty('keyContains', 'bar');
    expect(domain.limit).toBe(10);
  });
});
