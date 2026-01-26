import { z } from 'zod';

export const ApiKeyPermissionsSchema = z.object({
  read: z.boolean().default(true),
  write: z.boolean().default(true),
  delete: z.boolean().default(true),
  admin: z.boolean().default(false),
});

export const CreateApiKeyRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  expiresAt: z
    .union([z.string().datetime(), z.coerce.date().transform((d) => d.toISOString())])
    .optional(),
});

export const UpdateApiKeyRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: ApiKeyPermissionsSchema.optional(),
  isActive: z.boolean().optional(),
  expiresAt: z
    .union([z.string().datetime(), z.coerce.date().transform((d) => d.toISOString())])
    .optional(),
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
