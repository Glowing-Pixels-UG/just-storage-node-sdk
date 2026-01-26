import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { UploadOptionsCodec } from '../../src/schemas/index.js';

describe('UploadOptionsCodec', () => {
  it('encodes domain to wire (metadata JSON string)', () => {
    const domain = {
      namespace: 'ns',
      tenantId: 't',
      key: 'k',
      storageClass: 'hot',
      contentType: 'text/plain',
      metadata: { a: 'b' },
    };

    const wire = z.encode(UploadOptionsCodec, domain as any);
    expect(wire).toHaveProperty('namespace', 'ns');
    expect(wire).toHaveProperty('tenant_id', 't');
    expect(wire).toHaveProperty('metadata');
    expect(typeof wire.metadata).toBe('string');
  });

  it('decodes wire to domain (metadata JSON string -> object)', () => {
    const wire = {
      namespace: 'ns',
      tenant_id: 't',
      metadata: JSON.stringify({ x: 1 }),
    };

    const domain = z.decode(UploadOptionsCodec, wire);
    expect(domain).toHaveProperty('namespace', 'ns');
    expect(domain).toHaveProperty('tenantId', 't');
    expect(domain.metadata).toEqual({ x: 1 });
  });
});
