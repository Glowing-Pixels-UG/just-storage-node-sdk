import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  CreateApiKeyCodec,
  CreateApiKeyInputSchema,
  UpdateApiKeyCodec,
  UpdateApiKeyInputSchema,
} from '../../src/schemas/index.js';
import { validate } from '../../src/validation/index.js';

describe('API Key payload transforms (codecs)', () => {
  it('creates snake_case payload and serializes expiresAt Date', () => {
    const input = {
      name: 'key1',
      description: 'desc',
      permissions: { read: true, write: false, delete: false, admin: false },
      expiresAt: new Date('2025-01-01T00:00:00.000Z'),
    };

    const validated = validate(CreateApiKeyInputSchema, input, 'create payload');
    const payload = z.encode(CreateApiKeyCodec, validated);

    expect(payload).toHaveProperty('name', 'key1');
    expect(payload).toHaveProperty('description', 'desc');
    expect(payload).toHaveProperty('permissions');
    expect(payload).toHaveProperty('expires_at', '2025-01-01T00:00:00.000Z');
  });

  it('update payload maps isActive and expiresAt correctly', () => {
    const input = {
      name: 'key1-upd',
      isActive: false,
      expiresAt: '2026-02-02T12:00:00.000Z',
    };

    const validated = validate(UpdateApiKeyInputSchema, input, 'update payload');
    const payload = z.encode(UpdateApiKeyCodec, validated);

    expect(payload).toHaveProperty('name', 'key1-upd');
    expect(payload).toHaveProperty('is_active', false);
    expect(payload).toHaveProperty('expires_at', '2026-02-02T12:00:00.000Z');
  });

  it('create payload omits optional fields when not present', () => {
    const input = { name: 'only-name' };
    const validated = validate(CreateApiKeyInputSchema, input, 'create payload optional');
    const payload = z.encode(CreateApiKeyCodec, validated);
    expect(payload).toEqual({
      name: 'only-name',
      description: undefined,
      permissions: undefined,
      expires_at: undefined,
    });
  });

  it('create payload accepts expiresAt as ISO string', () => {
    const iso = '2026-01-26T05:17:52.326Z';
    const validated = validate(
      CreateApiKeyInputSchema,
      { name: 'a', expiresAt: iso },
      'create payload string',
    );
    const payload = z.encode(CreateApiKeyCodec, validated);
    expect(payload).toHaveProperty('expires_at', iso);
  });
});
