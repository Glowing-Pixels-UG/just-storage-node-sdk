/**
 * Download options schemas for input validation.
 */
import { z } from 'zod';

/**
 * Byte range format validation regex.
 * Matches: "bytes=0-1023" (closed range) or "bytes=1024-" (open-ended range)
 */
const BYTE_RANGE_REGEX = /^bytes=\d+(-\d*)?$/;

/**
 * Zod schema for download options.
 */
export const DownloadOptionsSchema = z.object({
  objectId: z.string().min(1, 'Object ID is required'),
  tenantId: z.string().min(1, 'Tenant ID is required'),
  range: z
    .string()
    .refine((val) => BYTE_RANGE_REGEX.test(val), {
      message: 'Range must be in format "bytes=start-end" or "bytes=start-"',
    })
    .optional(),
  signal: z.instanceof(AbortSignal).optional(),
});

/**
 * Inferred TypeScript type from DownloadOptionsSchema.
 */

/**
 * Zod schema for download by key options.
 */
export const DownloadByKeyOptionsSchema = z.object({
  namespace: z.string().min(1, 'Namespace is required').max(255),
  tenantId: z.string().min(1, 'Tenant ID is required'),
  key: z.string().min(1, 'Key is required').max(1024),
  range: z
    .string()
    .refine((val) => BYTE_RANGE_REGEX.test(val), {
      message: 'Range must be in format "bytes=start-end" or "bytes=start-"',
    })
    .optional(),
  signal: z.instanceof(AbortSignal).optional(),
});

/**
 * Inferred TypeScript type from DownloadByKeyOptionsSchema.
 */

/**
 * Enhanced download options with range parsing.
 */
export const DownloadOptionsEnhancedSchema = DownloadOptionsSchema.transform((opts) => {
  if (!opts.range) {
    return { ...opts, rangeStart: undefined, rangeEnd: undefined };
  }

  const match = opts.range.match(/^bytes=(\d+)-(\d+)?$/);
  if (match && match[1]) {
    return {
      ...opts,
      rangeStart: parseInt(match[1], 10),
      rangeEnd: match[2] ? parseInt(match[2], 10) : undefined,
    };
  }

  return { ...opts, rangeStart: undefined, rangeEnd: undefined };
});

/**
 * Inferred TypeScript type from DownloadOptionsEnhancedSchema.
 */
