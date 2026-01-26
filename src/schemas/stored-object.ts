/**
 * Stored object schema for runtime validation of server responses.
 */
import { z } from 'zod';
import { ObjectStatusSchema } from './object-status.js';
import { StorageClassSchema } from './storage-class.js';

/**
 * ISO datetime codec for bidirectional Date <-> ISO string conversion.
 * Use this for all timestamp fields to enable both parsing (decode) and encoding.
 */
export const IsoDatetimeCodec = z.codec(
  z.string().datetime(), // wire format (JSON)
  z.date(), // app/domain format
  {
    decode: (iso: string, _payload?: unknown): Date => new Date(iso),
    encode: (date: Date): string => date.toISOString(),
  },
);

/**
 * Zod schema for stored object metadata with coercion and validation.
 */
export const StoredObjectSchema = z.object({
  id: z.string().min(1, 'Object ID cannot be empty'),
  namespace: z.string().min(1, 'Namespace cannot be empty').max(255),
  tenant_id: z.string().min(1, 'Tenant ID cannot be empty'),
  key: z.string().max(1024).optional(),
  status: ObjectStatusSchema,
  storage_class: StorageClassSchema,
  content_hash: z.string().optional(),
  size_bytes: z.coerce.number().int().nonnegative().optional(),
  content_type: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  created_at: IsoDatetimeCodec,
  updated_at: IsoDatetimeCodec,
});

/**
 * Inferred TypeScript type from StoredObjectSchema.
 * Use this instead of the manual StoredObject interface for guaranteed type alignment.
 */

/**
 * Enhanced stored object with computed fields.
 */
export const StoredObjectEnhancedSchema = StoredObjectSchema.transform((obj) => ({
  ...obj,
  isActive: String(obj.status) === 'COMMITTED',
  isDeleted: String(obj.status) === 'DELETED',
  sizeKB: obj.size_bytes ? Math.round(obj.size_bytes / 1024) : null,
  sizeMB: obj.size_bytes ? (obj.size_bytes / (1024 * 1024)).toFixed(2) : null,
}));

/**
 * Inferred TypeScript type for enhanced stored object.
 */
