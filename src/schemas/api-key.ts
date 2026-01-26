import { z } from 'zod';

export const ApiKeyPermissionsSchema = z.object({
  read: z.boolean().default(true),
  write: z.boolean().default(true),
  delete: z.boolean().default(true),
  admin: z.boolean().default(false),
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
// eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
export const CreateApiKeyCodec = z.codec(CreateApiKeyWireSchema, CreateApiKeyRequestSchema, {
  decode: (wire: z.input<typeof CreateApiKeyWireSchema>) =>
    CreateApiKeyRequestSchema.parse({
      name: wire.name,
      description: wire.description,
      permissions: wire.permissions,
      expiresAt: wire.expires_at ? new Date(wire.expires_at) : undefined,
    }),
  encode: (domain: z.output<typeof CreateApiKeyRequestSchema>) => ({
    name: domain.name,
    description: domain.description,
    permissions: domain.permissions
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
        ApiKeyPermissionsSchema.parse(domain.permissions as any)
      : undefined,
    expires_at: domain.expiresAt
      ? domain.expiresAt instanceof Date
        ? domain.expiresAt.toISOString()
        : String(domain.expiresAt)
      : undefined,
  }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as unknown as any);

// eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
export const UpdateApiKeyCodec = z.codec(UpdateApiKeyWireSchema, UpdateApiKeyRequestSchema, {
  decode: (wire: z.input<typeof UpdateApiKeyWireSchema>) =>
    UpdateApiKeyRequestSchema.parse({
      name: wire.name,
      description: wire.description,
      permissions: wire.permissions,
      isActive: wire.is_active,
      expiresAt: wire.expires_at ? new Date(wire.expires_at) : undefined,
    }),
  encode: (domain: z.output<typeof UpdateApiKeyRequestSchema>) => ({
    name: domain.name,
    description: domain.description,
    permissions: domain.permissions
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
        ApiKeyPermissionsSchema.parse(domain.permissions as any)
      : undefined,
    is_active: domain.isActive,
    expires_at: domain.expiresAt
      ? domain.expiresAt instanceof Date
        ? domain.expiresAt.toISOString()
        : String(domain.expiresAt)
      : undefined,
  }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as unknown as any);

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
