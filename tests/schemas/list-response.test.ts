import { describe, expect, it } from 'vitest';
import {
  ListResponseSchema,
  ListResponseValidatedSchema,
} from '../../src/schemas/list-response.js';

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

describe('ListResponseSchema', () => {
  it('parses a valid list response', () => {
    const input = { objects: [makeObj('a')], total: 1, limit: 50, offset: 0 };
    expect(() => ListResponseSchema.parse(input)).not.toThrow();
  });

  it('rejects when objects length exceeds limit (validated schema)', () => {
    const input = { objects: [makeObj('a'), makeObj('b')], total: 2, limit: 1, offset: 0 };
    expect(() => ListResponseValidatedSchema.parse(input)).toThrow(/exceeds limit/);
  });

  it('rejects when offset exceeds total (validated schema)', () => {
    const input = { objects: [], total: 1, limit: 50, offset: 2 };
    expect(() => ListResponseValidatedSchema.parse(input)).toThrow(/Offset \(2\) exceeds total/);
  });
});
