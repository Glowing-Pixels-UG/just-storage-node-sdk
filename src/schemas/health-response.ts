/**
 * Health check response schemas.
 */
import { z } from 'zod';

/**
 * Zod schema for health check response.
 */
export const HealthResponseSchema = z.object({
  status: z.string(),
  service: z.string().optional(),
  version: z.string().optional(),
  timestamp: z.string().optional(),
  response_time_ms: z.coerce.number().optional(),
  uptime_seconds: z.coerce.number().optional(),
  security: z.unknown().optional(),
});

/**
 * Inferred TypeScript type from HealthResponseSchema.
 */

/**
 * Zod schema for readiness check response.
 */
export const ReadinessResponseSchema = z.object({
  status: z.string(),
  service: z.string().optional(),
  database: z.string().optional(),
  error: z.string().optional(),
  timestamp: z.string().optional(),
  response_time_ms: z.coerce.number().optional(),
  checks: z.unknown().optional(),
  security: z.unknown().optional(),
  issues: z.array(z.unknown()).optional(),
});

/**
 * Inferred TypeScript type from ReadinessResponseSchema.
 */

/**
 * Enhanced health response with status validation.
 */
export const HealthResponseValidatedSchema = HealthResponseSchema.refine(
  (data) => ['healthy', 'ok', 'up'].includes(data.status.toLowerCase()),
  { message: 'Health status indicates service is not healthy' },
);

/**
 * Inferred TypeScript type for validated health response.
 */
