/**
 * Validation utilities for runtime schema validation with Zod.
 */
import { z } from 'zod';

/**
 * Custom validation error that wraps Zod errors.
 */
export class ValidationError extends Error {
  public readonly zodError: z.ZodError | undefined;
  public readonly code = 'VALIDATION_ERROR';

  constructor(message: string, options?: { zodError?: z.ZodError; cause?: Error }) {
    super(message);
    // support optional `cause` in older Node versions
    if (options?.cause !== undefined) {
      (this as any).cause = options.cause;
    }
    this.name = 'ValidationError';
    this.zodError = options?.zodError ?? undefined;

    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ValidationError);
    }
  }

  /**
   * Get formatted error messages from Zod error.
   */
  get errors(): string[] {
    if (!this.zodError) return [this.message];
    return this.zodError.issues.map(
      (err: z.ZodIssue) => `${err.path.length > 0 ? `${err.path.join('.')}: ` : ''}${err.message}`,
    );
  }

  /**
   * Get pretty-printed error message.
   */
  override toString(): string {
    return `${this.name}: ${this.message}\\n${this.errors.join('\\n')}`;
  }
}

/**
 * Validate data against a Zod schema, throwing ValidationError on failure.
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @param context - Optional context description for error messages
 * @returns Validated and typed data
 * @throws ValidationError if validation fails
 *
 * @example
 * ```ts
 * const options = validate(UploadOptionsSchema, userInput, 'upload options');
 * ```
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown, context?: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const contextMsg = context ? ` (${context})` : '';
    throw new ValidationError(`Validation failed${contextMsg}`, { zodError: result.error });
  }
  return result.data;
}

/**
 * Validate data against a Zod schema, returning a result object.
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Result object with success flag and data or error
 *
 * @example
 * ```ts
 * const result = validateSafe(StoredObjectSchema, responseData);
 * if (result.success) {
 *   console.log(result.data);
 * } else {
 *   console.error(result.error);
 * }
 * ```
 */
export function validateSafe<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): { success: true; data: T } | { success: false; error: z.ZodError } {
  return schema.safeParse(data);
}

/**
 * Async variant of validate for schemas with async refinements.
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @param context - Optional context description for error messages
 * @returns Promise of validated and typed data
 * @throws ValidationError if validation fails
 */
export async function validateAsync<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  context?: string,
): Promise<T> {
  const result = await schema.safeParseAsync(data);
  if (!result.success) {
    const contextMsg = context ? ` (${context})` : '';
    throw new ValidationError(`Validation failed${contextMsg}`, { zodError: result.error });
  }
  return result.data;
}

/**
 * Async variant of validateSafe for schemas with async refinements.
 *
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Promise of result object with success flag and data or error
 */
export async function validateSafeAsync<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): Promise<{ success: true; data: T } | { success: false; error: z.ZodError }> {
  return schema.safeParseAsync(data);
}

/**
 * Format Zod error for logging or display.
 *
 * @param error - Zod error to format
 * @param options - Formatting options
 * @returns Formatted error string
 *
 * @example
 * ```ts
 * try {
 *   schema.parse(data);
 * } catch (err) {
 *   if (err instanceof z.ZodError) {
 *     console.error(formatZodError(err));
 *   }
 * }
 * ```
 */
export function formatZodError(
  error: z.ZodError,
  options?: { includeInput?: boolean; maxErrors?: number },
): string {
  const { maxErrors } = options ?? {};

  // Use Zod v4's `treeifyError` for structured formatting. Do not provide v3 fallbacks.
  let prettyStr: string;
  const zHelpers = z as unknown as {
    treeifyError?: (err: z.ZodError) => unknown;
  };

  if (typeof zHelpers.treeifyError === 'function') {
    const maybe = zHelpers.treeifyError(error);
    prettyStr = typeof maybe === 'string' ? maybe : JSON.stringify(maybe, null, 2);
  } else {
    prettyStr = error.message;
  }

  if (maxErrors) {
    const lines = prettyStr.split('\n');
    return lines.slice(0, maxErrors + 2).join('\n');
  }

  return prettyStr;
}

/**
 * Create a validation function bound to a specific schema.
 * Useful for creating reusable validators.
 *
 * @param schema - Zod schema to bind
 * @param context - Optional context for error messages
 * @returns Validation function
 *
 * @example
 * ```ts
 * const validateUploadOptions = createValidator(UploadOptionsSchema, 'upload options');
 * const options = validateUploadOptions(userInput);
 * ```
 */
export function createValidator<T>(schema: z.ZodSchema<T>, context?: string): (data: unknown) => T {
  return (data: unknown): T => validate(schema, data, context);
}

/**
 * Create a safe validation function bound to a specific schema.
 *
 * @param schema - Zod schema to bind
 * @returns Safe validation function
 */
export function createSafeValidator<T>(
  schema: z.ZodSchema<T>,
): (data: unknown) => { success: true; data: T } | { success: false; error: z.ZodError } {
  return (data: unknown) => validateSafe(schema, data);
}
