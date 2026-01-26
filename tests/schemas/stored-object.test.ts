import { describe, expect, it } from 'vitest';
import { StoredObjectEnhancedSchema, StoredObjectSchema } from '../../src/schemas/stored-object.js';

describe('StoredObjectSchema', () => {
  const validObj = {
    id: 'obj_123',
    namespace: 'docs',
    tenant_id: 'tenant-1',
    key: 'file.pdf',
    status: 'COMMITTED',
    storage_class: 'hot',
    content_hash: 'abc123',
    size_bytes: 1024,
    content_type: 'application/pdf',
    metadata: { foo: 'bar' },
    created_at: '2026-01-26T00:00:00Z',
    updated_at: '2026-01-26T00:00:00Z',
  };

  it('parses valid stored object', () => {
    const parsed = StoredObjectSchema.parse(validObj);
    expect(parsed.id).toBe('obj_123');
    expect(parsed.created_at).toBeInstanceOf(Date);
  });

  it('coerces string dates to Date objects', () => {
    const parsed = StoredObjectSchema.parse(validObj);
    expect(parsed.created_at).toBeInstanceOf(Date);
    expect(parsed.updated_at).toBeInstanceOf(Date);
  });

  it('defaults metadata to empty object', () => {
    const obj = { ...validObj, metadata: undefined };
    const parsed = StoredObjectSchema.parse(obj);
    expect(parsed.metadata).toEqual({});
  });

  it('rejects empty id', () => {
    expect(() => StoredObjectSchema.parse({ ...validObj, id: '' })).toThrow(
      /Object ID cannot be empty/,
    );
  });

  it('rejects namespace exceeding 255 chars', () => {
    expect(() => StoredObjectSchema.parse({ ...validObj, namespace: 'x'.repeat(256) })).toThrow();
  });

  it('rejects key exceeding 1024 chars', () => {
    expect(() => StoredObjectSchema.parse({ ...validObj, key: 'x'.repeat(1025) })).toThrow();
  });

  it('rejects negative size_bytes', () => {
    expect(() => StoredObjectSchema.parse({ ...validObj, size_bytes: -1 })).toThrow();
  });
});

describe('StoredObjectEnhancedSchema', () => {
  const validObj = {
    id: 'obj_123',
    namespace: 'docs',
    tenant_id: 'tenant-1',
    status: 'COMMITTED',
    storage_class: 'hot',
    size_bytes: 2048,
    metadata: {},
    created_at: '2026-01-26T00:00:00Z',
    updated_at: '2026-01-26T00:00:00Z',
  };

  it('adds computed fields', () => {
    const enhanced = StoredObjectEnhancedSchema.parse(validObj);
    expect(enhanced.isActive).toBe(true);
    expect(enhanced.isDeleted).toBe(false);
    expect(enhanced.sizeKB).toBe(2);
    expect(enhanced.sizeMB).toBe('0.00');
  });

  it('handles DELETED status', () => {
    const enhanced = StoredObjectEnhancedSchema.parse({ ...validObj, status: 'DELETED' });
    expect(enhanced.isActive).toBe(false);
    expect(enhanced.isDeleted).toBe(true);
  });

  it('handles missing size_bytes', () => {
    const enhanced = StoredObjectEnhancedSchema.parse({ ...validObj, size_bytes: undefined });
    expect(enhanced.sizeKB).toBeNull();
    expect(enhanced.sizeMB).toBeNull();
  });
});
