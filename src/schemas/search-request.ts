import { z } from 'zod';
import { StorageClassSchema } from './storage-class.js';

export const SizeRangeSchema = z.object({
  min: z.coerce.number().int().nonnegative().optional(),
  max: z.coerce.number().int().nonnegative().optional(),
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
    limit: z.coerce.number().int().positive().max(1000).default(100).optional(),
    offset: z.coerce.number().int().nonnegative().default(0).optional(),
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
// eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
export const SearchRequestCodec = z.codec(SearchRequestWireSchema, SearchRequestSchema, {
  decode: (wire: z.input<typeof SearchRequestWireSchema>) => {
    const mapped = {
      namespace: wire['namespace'],
      tenantId: wire['tenant_id'],
      query: wire['query'],
      keyContains: wire['key_contains'],
      contentType: wire['content_type'],
      storageClass: wire['storage_class'],
      sizeRange: wire['size_range'],
      limit: wire['limit'],
      offset: wire['offset'],
    } as z.input<typeof SearchRequestSchema>;
    return SearchRequestSchema.parse(mapped);
  },
  encode: (domain: z.output<typeof SearchRequestSchema>) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const out: z.input<typeof SearchRequestWireSchema> = {
      namespace: domain.namespace,
      tenant_id: domain.tenantId,
    } as z.input<typeof SearchRequestWireSchema>;

    if (domain.query !== undefined) out['query'] = domain.query;
    if (domain.keyContains !== undefined) out['key_contains'] = domain.keyContains;
    if (domain.contentType !== undefined) out['content_type'] = domain.contentType;
    if (domain.storageClass !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
      out['storage_class'] = domain.storageClass as any;
    }
    if (domain.sizeRange !== undefined) out['size_range'] = domain.sizeRange;
    if (domain.limit !== undefined) out['limit'] = domain.limit;
    if (domain.offset !== undefined) out['offset'] = domain.offset;

    return out;
  },
} as unknown as z.ZodTypeAny);
