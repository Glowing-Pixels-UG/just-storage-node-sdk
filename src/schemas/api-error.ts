/**
 * API error response schema for structured error handling.
 */
import { z } from 'zod';

/**
 * Zod schema for API error response body.
 */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    request_id: z.string().optional(),
  }),
  status: z.coerce.number().int().min(400).max(599),
});

/**
 * Inferred TypeScript type from ApiErrorSchema.
 */

/**
 * Discriminated union for different error types based on status code.
 */
export const ApiErrorDiscriminatedSchema = z.discriminatedUnion('status', [
  // 4xx Client Errors
  z.object({
    status: z.literal(400),
    error: z.object({
      code: z.literal('BAD_REQUEST'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(401),
    error: z.object({
      code: z.literal('UNAUTHORIZED'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(403),
    error: z.object({
      code: z.literal('FORBIDDEN'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(404),
    error: z.object({
      code: z.literal('NOT_FOUND'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(409),
    error: z.object({
      code: z.literal('CONFLICT'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(413),
    error: z.object({
      code: z.literal('PAYLOAD_TOO_LARGE'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(429),
    error: z.object({
      code: z.literal('TOO_MANY_REQUESTS'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  // 5xx Server Errors
  z.object({
    status: z.literal(500),
    error: z.object({
      code: z.literal('INTERNAL_SERVER_ERROR'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(503),
    error: z.object({
      code: z.literal('SERVICE_UNAVAILABLE'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
  z.object({
    status: z.literal(504),
    error: z.object({
      code: z.literal('GATEWAY_TIMEOUT'),
      message: z.string(),
      details: z.unknown().optional(),
      request_id: z.string().optional(),
    }),
  }),
]);

/**
 * Inferred TypeScript type from ApiErrorDiscriminatedSchema.
 */
