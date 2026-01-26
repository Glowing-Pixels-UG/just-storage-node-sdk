import { describe, expect, it } from 'vitest';
import {
  SearchResponseSchema,
  SearchResponseValidatedSchema,
} from '../../src/schemas/search-response.js';

function makeObj(id: string) {
  return {
    id,
    namespace: 'ns',
    tenant_id: 'tenant-1',
    key: 'k',
    status: 'COMMITTED',
    storage_class: 'hot',
    metadata: {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

describe('SearchResponseSchema', () => {
  it('parses simple search response', () => {
    const input = { objects: [makeObj('a')], total: 1, limit: 50, offset: 0 };
    expect(() => SearchResponseSchema.parse(input)).not.toThrow();
  });

  it('validates invariants', () => {
    const input = { objects: [makeObj('a'), makeObj('b')], total: 2, limit: 1, offset: 0 };
    expect(() => SearchResponseValidatedSchema.parse(input)).toThrow(/exceeds limit/);
  });
});
