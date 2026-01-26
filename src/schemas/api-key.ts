import { z } from 'zod';

export const ApiKeyPermissionsSchema = z.object({
  read: z.boolean(),
  write: z.boolean(),
  delete: z.boolean(),
  admin: z.boolean(),
});

// Input schemas (accept flexible input e.g., ISO string for dates)
export const CreateApiKeyInputSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  // Normalize string -> Date so input-level schema accepts string or Date
  expiresAt: z
    .preprocess((v) => {
      if (typeof v === 'string') return new Date(v);
      return v;
    }, z.date())
    .optional(),
});

export const UpdateApiKeyInputSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  isActive: z.boolean().optional(),
  expiresAt: z
    .preprocess((v) => {
      if (typeof v === 'string') return new Date(v);
      return v;
    }, z.date())
    .optional(),
});

// Domain request schemas (no preprocess) - safe for codecs and encoding
export const CreateApiKeyRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  expiresAt: z.date().optional(),
});

export const UpdateApiKeyRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.date().optional(),
});

// Wire schemas (snake_case payloads)
export const CreateApiKeyWireSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  expires_at: z.string().datetime().optional(),
});

export const UpdateApiKeyWireSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  is_active: z.boolean().optional(),
  expires_at: z.string().datetime().optional(),
});

/**
 * Codecs: wire (snake_case JSON) <-> domain (camelCase) request shapes
 */
export const CreateApiKeyCodec = z.codec(CreateApiKeyWireSchema, CreateApiKeyRequestSchema, {
  decode: (
    wire: z.input<typeof CreateApiKeyWireSchema>,
    _payload?: unknown,
  ): z.output<typeof CreateApiKeyRequestSchema> =>
    CreateApiKeyRequestSchema.parse({
      name: wire.name,
      description: wire.description,
      permissions: wire.permissions,
      expiresAt: wire.expires_at ? new Date(wire.expires_at) : undefined,
    }),
  encode: (
    domain: z.output<typeof CreateApiKeyRequestSchema>,
  ): z.input<typeof CreateApiKeyWireSchema> => ({
    name: domain.name,
    description: domain.description,
    permissions: domain.permissions,
    expires_at: domain.expiresAt instanceof Date ? domain.expiresAt.toISOString() : undefined,
  }),
});

export const UpdateApiKeyCodec = z.codec(UpdateApiKeyWireSchema, UpdateApiKeyRequestSchema, {
  decode: (
    wire: z.input<typeof UpdateApiKeyWireSchema>,
    _payload?: unknown,
  ): z.output<typeof UpdateApiKeyRequestSchema> =>
    UpdateApiKeyRequestSchema.parse({
      name: wire.name,
      description: wire.description,
      permissions: wire.permissions,
      isActive: wire.is_active,
      expiresAt: wire.expires_at ? new Date(wire.expires_at) : undefined,
    }),
  encode: (
    domain: z.output<typeof UpdateApiKeyRequestSchema>,
  ): z.input<typeof UpdateApiKeyWireSchema> => ({
    name: domain.name,
    description: domain.description,
    permissions: domain.permissions,
    is_active: domain.isActive,
    expires_at: domain.expiresAt instanceof Date ? domain.expiresAt.toISOString() : undefined,
  }),
});

export const ApiKeyDtoSchema = z.object({
  id: z.string().min(1),
  tenant_id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  permissions: ApiKeyPermissionsSchema,
  is_active: z.boolean(),
  expires_at: z.string().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  last_used_at: z.string().optional(),
});

export const ApiKeyListResponseSchema = z.object({
  api_keys: z.array(ApiKeyDtoSchema),
  total: z.number().int().nonnegative(),
});
