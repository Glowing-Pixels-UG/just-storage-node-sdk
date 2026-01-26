/**
 * Upload options schema for input validation.
 */
import { z } from 'zod';
import { StorageClassSchema } from './storage-class.js';

/**
 * Metadata codec for bidirectional JSON string <-> Record serialization.
 * Codecs enable safe round-trip encoding/decoding at network boundaries.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
export const MetadataCodec = z.codec(z.string(), z.record(z.string(), z.unknown()), {
  decode: (val: string) => {
    try {
      return JSON.parse(val) as Record<string, unknown>;
    } catch (err) {
      // In Zod v4, codec decode errors should be thrown, not pushed to ctx.
      // The codec layer handles them appropriately.
      throw new Error(
        `Invalid JSON metadata: ${err instanceof Error ? err.message : 'invalid json'}`,
      );
    }
  },
  encode: (obj: Record<string, unknown>) => JSON.stringify(obj),
});

/**
 * Zod schema for upload options with comprehensive validation.
 */
export const UploadOptionsSchema = z
  .object({
    namespace: z.string().min(1, 'Namespace is required').max(255),
    tenantId: z.string().min(1, 'Tenant ID is required'),
    key: z
      .string()
      .min(1)
      .max(1024)
      .refine((key) => !key.includes('..'), {
        message: 'Key cannot contain ".." sequences (path traversal)',
      })
      .optional(),
    storageClass: StorageClassSchema.optional(),
    contentType: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
    signal: z.instanceof(AbortSignal).optional(),
  })
  .superRefine((data, ctx) => {
    // Validate metadata keys (alphanumeric, hyphen, underscore only)
    if (data.metadata) {
      for (const key of Object.keys(data.metadata)) {
        if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Invalid metadata key: "${key}". Use only alphanumeric characters, hyphens, and underscores.`,
            path: ['metadata', key],
          });
        }
      }

      // Validate serialized metadata size (10KB limit)
      const serialized = JSON.stringify(data.metadata);
      if (serialized.length > 10_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Metadata exceeds 10KB when serialized (${serialized.length} bytes)`,
          path: ['metadata'],
        });
      }
    }

    // Validate key format if provided
    if (data.key) {
      if (data.key.startsWith('/') || data.key.endsWith('/')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Key cannot start or end with "/"',
          path: ['key'],
        });
      }

      if (data.key.includes('//')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Key cannot contain consecutive slashes "//"',
          path: ['key'],
        });
      }
    }
  });

/**
 * Inferred TypeScript type from UploadOptionsSchema.
 */

/**
 * Normalized upload options with preprocessing.
 */
export const UploadOptionsNormalizedSchema = z.preprocess((data: unknown) => {
  if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;
    return {
      ...obj,
      namespace:
        typeof obj['namespace'] === 'string' ? obj['namespace'].toLowerCase() : obj['namespace'],
      key: typeof obj['key'] === 'string' ? obj['key'].trim() : obj['key'],
    };
  }
  return data;
}, UploadOptionsSchema);

// Wire schema for upload options (used for building query params / headers)
export const UploadOptionsWireSchema = z.object({
  namespace: z.string().min(1).max(255),
  tenant_id: z.string().min(1),
  key: z.string().min(1).max(1024).optional(),
  storage_class: StorageClassSchema.optional(),
  content_type: z.string().optional(),
  metadata: z.string().optional(), // JSON string in header
});

// eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
export const UploadOptionsCodec = z.codec(UploadOptionsWireSchema, UploadOptionsSchema, {
  decode: (wire) => {
    const parsedMeta = wire.metadata ? MetadataCodec.decode(wire.metadata) : undefined;
    return UploadOptionsSchema.parse({
      namespace: wire.namespace,
      tenantId: wire.tenant_id,
      key: wire.key,
      storageClass: wire.storage_class,
      contentType: wire.content_type,
      metadata: parsedMeta,
    });
  },
  encode: (domain) => ({
    namespace: domain.namespace,
    tenant_id: domain.tenantId,
    key: domain.key,
    storage_class: domain.storageClass,
    content_type: domain.contentType,
    metadata: domain.metadata ? MetadataCodec.encode(domain.metadata) : undefined,
  }),
});

/**
 * Inferred TypeScript type from UploadOptionsNormalizedSchema.
 */
