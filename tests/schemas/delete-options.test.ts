import { describe, expect, it } from 'vitest';
import { DeleteOptionsSchema } from '../../src/schemas/delete-options.js';

describe('DeleteOptionsSchema', () => {
  it('parses valid delete options', () => {
    const valid = { objectId: 'obj_123', tenantId: 'tenant-1' };
    const parsed = DeleteOptionsSchema.parse(valid);
    expect(parsed.objectId).toBe('obj_123');
    expect(parsed.tenantId).toBe('tenant-1');
  });

  it('rejects empty objectId', () => {
    expect(() => DeleteOptionsSchema.parse({ objectId: '', tenantId: 'tenant-1' })).toThrow(
      /Object ID is required/,
    );
  });

  it('rejects empty tenantId', () => {
    expect(() => DeleteOptionsSchema.parse({ objectId: 'obj_123', tenantId: '' })).toThrow(
      /Tenant ID is required/,
    );
  });

  it('accepts optional signal', () => {
    const controller = new AbortController();
    const valid = { objectId: 'obj_123', tenantId: 'tenant-1', signal: controller.signal };
    expect(() => DeleteOptionsSchema.parse(valid)).not.toThrow();
  });
});
