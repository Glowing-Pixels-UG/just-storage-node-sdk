import { describe, expect, it } from 'vitest';
import {
  DownloadByKeyOptionsSchema,
  DownloadOptionsEnhancedSchema,
  DownloadOptionsSchema,
} from '../../src/schemas/download-options.js';

describe('DownloadOptionsSchema', () => {
  it('parses valid options', () => {
    const valid = { objectId: 'obj_123', tenantId: 'tenant-1' };
    expect(() => DownloadOptionsSchema.parse(valid)).not.toThrow();
  });

  it('accepts valid range header', () => {
    const valid = { objectId: 'obj_123', tenantId: 'tenant-1', range: 'bytes=0-1023' };
    expect(() => DownloadOptionsSchema.parse(valid)).not.toThrow();
  });

  it('accepts open-ended range', () => {
    const valid = { objectId: 'obj_123', tenantId: 'tenant-1', range: 'bytes=1024-' };
    expect(() => DownloadOptionsSchema.parse(valid)).not.toThrow();
  });

  it('rejects invalid range format', () => {
    const invalid = { objectId: 'obj_123', tenantId: 'tenant-1', range: '0-100' };
    expect(() => DownloadOptionsSchema.parse(invalid)).toThrow(/bytes=start-end/);
  });

  it('rejects empty objectId', () => {
    expect(() => DownloadOptionsSchema.parse({ objectId: '', tenantId: 't' })).toThrow();
  });
});

describe('DownloadByKeyOptionsSchema', () => {
  it('parses valid options', () => {
    const valid = { namespace: 'docs', tenantId: 'tenant-1', key: 'file.pdf' };
    expect(() => DownloadByKeyOptionsSchema.parse(valid)).not.toThrow();
  });

  it('rejects key exceeding 1024 chars', () => {
    const invalid = { namespace: 'docs', tenantId: 'tenant-1', key: 'x'.repeat(1025) };
    expect(() => DownloadByKeyOptionsSchema.parse(invalid)).toThrow();
  });
});

describe('DownloadOptionsEnhancedSchema', () => {
  it('parses range into rangeStart and rangeEnd', () => {
    const input = { objectId: 'obj_123', tenantId: 't', range: 'bytes=100-200' };
    const enhanced = DownloadOptionsEnhancedSchema.parse(input);
    expect(enhanced.rangeStart).toBe(100);
    expect(enhanced.rangeEnd).toBe(200);
  });

  it('handles open-ended range', () => {
    const input = { objectId: 'obj_123', tenantId: 't', range: 'bytes=500-' };
    const enhanced = DownloadOptionsEnhancedSchema.parse(input);
    expect(enhanced.rangeStart).toBe(500);
    expect(enhanced.rangeEnd).toBeUndefined();
  });

  it('handles missing range', () => {
    const input = { objectId: 'obj_123', tenantId: 't' };
    const enhanced = DownloadOptionsEnhancedSchema.parse(input);
    expect(enhanced.rangeStart).toBeUndefined();
    expect(enhanced.rangeEnd).toBeUndefined();
  });
});
