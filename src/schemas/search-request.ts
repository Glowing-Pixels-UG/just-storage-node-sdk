import { z } from 'zod';
import { StorageClassSchema } from './storage-class.js';

export const SizeRangeSchema = z.object({
  min: z.number().int().nonnegative().optional(),
  max: z.number().int().nonnegative().optional(),
});

export const SearchRequestSchema = z
  .object({
    namespace: z.string().min(1, 'Namespace is required').max(255),
    tenantId: z.string().min(1, 'Tenant ID is required'),
    query: z.string().optional(),
    keyContains: z.string().optional(),
    contentType: z.string().optional(),
    storageClass: StorageClassSchema.optional(),
    sizeRange: SizeRangeSchema.optional(),
    limit: z.number().int().positive().max(1000).default(100).optional(),
    offset: z.number().int().nonnegative().default(0).optional(),
    signal: z.instanceof(AbortSignal).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.sizeRange && data.sizeRange.min !== undefined && data.sizeRange.max !== undefined) {
      if (data.sizeRange.min > data.sizeRange.max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'sizeRange.min cannot be greater than sizeRange.max',
          path: ['sizeRange'],
        });
      }
    }
  });

// Wire schema for search request (snake_case keys received/sent over the network)
export const SearchRequestWireSchema = z.object({
  namespace: z.string().min(1, 'Namespace is required').max(255),
  tenant_id: z.string().min(1, 'Tenant ID is required'),
  query: z.string().optional(),
  key_contains: z.string().optional(),
  content_type: z.string().optional(),
  storage_class: StorageClassSchema.optional(),
  size_range: SizeRangeSchema.optional(),
  limit: z.number().int().positive().max(1000).optional(),
  offset: z.number().int().nonnegative().optional(),
});

/**
 * Codec: wire (snake_case JSON) <-> domain (camelCase) SearchRequest
 */
const _SearchRequestCodecImpl = z.codec(SearchRequestWireSchema, SearchRequestSchema, {
  decode: (wire: z.input<typeof SearchRequestWireSchema>, _payload?: unknown) => {
    const mapped: z.input<typeof SearchRequestSchema> = {
      namespace: wire.namespace,
      tenantId: wire.tenant_id,
      query: wire.query,
      keyContains: wire.key_contains,
      contentType: wire.content_type,
      storageClass: wire.storage_class,
      sizeRange: wire.size_range,
      limit: wire.limit,
      offset: wire.offset,
    };
    return SearchRequestSchema.parse(mapped);
  },
  encode: (
    domain: z.output<typeof SearchRequestSchema>,
  ): z.input<typeof SearchRequestWireSchema> => {
    const wire: z.input<typeof SearchRequestWireSchema> = {
      namespace: domain.namespace,
      tenant_id: domain.tenantId,
      query: domain.query,
      key_contains: domain.keyContains,
      content_type: domain.contentType,
      storage_class: domain.storageClass,
      size_range: domain.sizeRange,
      limit: domain.limit,
      offset: domain.offset,
    };
    return wire;
  },
});

export const SearchRequestCodec = _SearchRequestCodecImpl;
