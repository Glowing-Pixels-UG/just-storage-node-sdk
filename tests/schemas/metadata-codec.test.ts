import { describe, expect, it } from 'vitest';
import { MetadataCodec } from '../../src/schemas/upload-options.js';

describe('MetadataCodec', () => {
  it('decodes valid JSON string to object', () => {
    const decoded = MetadataCodec.decode('{"a":1}');
    expect(decoded).toEqual({ a: 1 });
  });

  it('throws on invalid JSON', () => {
    expect(() => MetadataCodec.decode('invalid')).toThrow(/Invalid JSON metadata/);
  });

  it('encodes object to JSON string', () => {
    const encoded = MetadataCodec.encode({ foo: 'bar' });
    expect(encoded).toBe('{"foo":"bar"}');
  });
});
