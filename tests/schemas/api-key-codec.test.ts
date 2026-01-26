import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CreateApiKeyCodec, UpdateApiKeyCodec } from '../../src/schemas/index.js';

describe('API Key codecs (decode)', () => {
  it('decodes wire payload to domain (CreateApiKeyCodec)', () => {
    const wire = {
      name: 'k',
      description: 'd',
      permissions: { read: true, write: true, delete: false, admin: false },
      expires_at: '2025-01-02T00:00:00.000Z',
    };

    const domain = z.decode(CreateApiKeyCodec, wire);
    expect(domain).toHaveProperty('name', 'k');
    expect(domain.expiresAt).toBeInstanceOf(Date);
    expect(domain.expiresAt?.toISOString()).toBe('2025-01-02T00:00:00.000Z');
  });

  it('decodes wire payload to domain (UpdateApiKeyCodec)', () => {
    const wire = {
      name: 'k2',
      is_active: false,
      expires_at: '2026-03-03T12:00:00.000Z',
    };

    const domain = z.decode(UpdateApiKeyCodec, wire);
    expect(domain).toHaveProperty('name', 'k2');
    expect(domain.expiresAt).toBeInstanceOf(Date);
    expect(domain.expiresAt?.toISOString()).toBe('2026-03-03T12:00:00.000Z');
    expect(domain.isActive).toBe(false);
  });
});
