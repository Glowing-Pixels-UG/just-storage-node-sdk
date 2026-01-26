import { describe, expect, it } from 'vitest';
import {
  DownloadMetadataEnhancedSchema,
  DownloadMetadataSchema,
} from '../../src/schemas/download-metadata.js';

describe('DownloadMetadataSchema', () => {
  it('parses valid metadata', () => {
    const valid = {
      objectId: 'obj_123',
      contentHash: 'sha256:abc',
      sizeBytes: 1024,
      contentType: 'application/json',
      etag: '"abc123"',
    };
    const parsed = DownloadMetadataSchema.parse(valid);
    expect(parsed.objectId).toBe('obj_123');
    expect(parsed.sizeBytes).toBe(1024);
  });

  it('coerces numeric sizeBytes from string', () => {
    const input = { objectId: 'obj_123', sizeBytes: '2048' };
    const parsed = DownloadMetadataSchema.parse(input);
    expect(parsed.sizeBytes).toBe(2048);
  });

  it('rejects empty objectId', () => {
    expect(() => DownloadMetadataSchema.parse({ objectId: '' })).toThrow();
  });

  it('rejects negative sizeBytes', () => {
    expect(() => DownloadMetadataSchema.parse({ objectId: 'obj_1', sizeBytes: -1 })).toThrow();
  });
});

describe('DownloadMetadataEnhancedSchema', () => {
  it('adds computed size fields', () => {
    const input = { objectId: 'obj_123', sizeBytes: 3072 };
    const enhanced = DownloadMetadataEnhancedSchema.parse(input);
    expect(enhanced.sizeKB).toBe(3);
    expect(enhanced.sizeMB).toBe('0.00');
    expect(enhanced.hasHash).toBe(false);
  });

  it('sets hasHash to true when contentHash present', () => {
    const input = { objectId: 'obj_123', contentHash: 'abc' };
    const enhanced = DownloadMetadataEnhancedSchema.parse(input);
    expect(enhanced.hasHash).toBe(true);
  });
});
