/**
 * Download metadata schema for object download responses.
 */
import { z } from 'zod';

/**
 * Zod schema for download metadata extracted from response headers.
 */
export const DownloadMetadataSchema = z.object({
  objectId: z.string().min(1),
  contentHash: z.string().optional(),
  sizeBytes: z.coerce.number().int().nonnegative().optional(),
  contentType: z.string().optional(),
  etag: z.string().optional(),
});

/**
 * Inferred TypeScript type from DownloadMetadataSchema.
 */

/**
 * Enhanced download metadata with computed fields.
 */
export const DownloadMetadataEnhancedSchema = DownloadMetadataSchema.transform((meta) => ({
  ...meta,
  sizeKB: meta.sizeBytes ? Math.round(meta.sizeBytes / 1024) : null,
  sizeMB: meta.sizeBytes ? (meta.sizeBytes / (1024 * 1024)).toFixed(2) : null,
  hasHash: Boolean(meta.contentHash),
}));

/**
 * Inferred TypeScript type for enhanced download metadata.
 */
