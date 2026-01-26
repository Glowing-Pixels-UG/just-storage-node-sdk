/**
 * Error codes for JustStorage SDK.
 */
export enum ErrorCode {
  // Network errors
  NetworkError = 'NETWORK_ERROR',
  TimeoutError = 'TIMEOUT_ERROR',
  AbortError = 'ABORT_ERROR',

  // Authentication errors
  Unauthorized = 'UNAUTHORIZED',
  Forbidden = 'FORBIDDEN',
  InvalidToken = 'INVALID_TOKEN',

  // Client errors
  BadRequest = 'BAD_REQUEST',
  NotFound = 'NOT_FOUND',
  Conflict = 'CONFLICT',
  PayloadTooLarge = 'PAYLOAD_TOO_LARGE',
  UnsupportedMediaType = 'UNSUPPORTED_MEDIA_TYPE',

  // Server errors
  InternalServerError = 'INTERNAL_SERVER_ERROR',
  ServiceUnavailable = 'SERVICE_UNAVAILABLE',
  GatewayTimeout = 'GATEWAY_TIMEOUT',

  // Rate limiting
  TooManyRequests = 'TOO_MANY_REQUESTS',

  // SDK errors
  InvalidConfiguration = 'INVALID_CONFIGURATION',
  ValidationError = 'VALIDATION_ERROR',
  StreamError = 'STREAM_ERROR',
  ChecksumMismatch = 'CHECKSUM_MISMATCH',

  // Unknown
  Unknown = 'UNKNOWN',
}

/**
 * Base error class for all JustStorage SDK errors.
 */
export class JustStorageError extends Error {
  /**
   * Stable error code for programmatic handling.
   */
  public readonly code: ErrorCode;

  /**
   * HTTP status code (if applicable).
   */
  public readonly status?: number;

  /**
   * Request ID for debugging (from server).
   */
  public readonly requestId?: string;

  /**
   * Whether this error is retryable.
   */
  public readonly retryable: boolean;

  /**
   * Sanitized endpoint (no secrets).
   */
  public readonly endpoint?: string;

  /**
   * HTTP method.
   */
  public readonly method?: string;

  /**
   * Additional context for debugging.
   */
  public readonly context?: Record<string, unknown>;

  constructor(options: {
    message: string;
    code: ErrorCode;
    status?: number;
    requestId?: string;
    retryable?: boolean;
    endpoint?: string;
    method?: string;
    context?: Record<string, unknown>;
    cause?: Error;
  }) {
    super(options.message);
    // Assign `cause` manually for environments where Error constructor doesn't accept options
    if (options.cause !== undefined) {
      (this as any).cause = options.cause;
    }
    this.name = 'JustStorageError';
    this.code = options.code;
    if (options.status !== undefined) this.status = options.status;
    if (options.requestId !== undefined) this.requestId = options.requestId;
    this.retryable = options.retryable ?? false;
    if (options.endpoint !== undefined) this.endpoint = options.endpoint;
    if (options.method !== undefined) this.method = options.method;
    if (options.context !== undefined) this.context = options.context;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Convert error to JSON for logging.
   */
  public toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      status: this.status,
      requestId: this.requestId,
      retryable: this.retryable,
      endpoint: this.endpoint,
      method: this.method,
      context: this.context,
      stack: this.stack,
    };
  }
}

/**
 * Network-related errors (DNS, connection failures, etc.).
 */
export class NetworkError extends JustStorageError {
  constructor(message: string, cause?: Error) {
    super({
      message,
      code: ErrorCode.NetworkError,
      retryable: true,
      ...(cause ? { cause } : {}),
    });
    this.name = 'NetworkError';
  }
}

/**
 * Request timeout error.
 */
export class TimeoutError extends JustStorageError {
  constructor(message: string, timeout: number) {
    super({
      message,
      code: ErrorCode.TimeoutError,
      retryable: true,
      context: { timeout },
    });
    this.name = 'TimeoutError';
  }
}

/**
 * Request was aborted by the user.
 */
export class AbortError extends JustStorageError {
  constructor(message: string = 'Request was aborted') {
    super({
      message,
      code: ErrorCode.AbortError,
      retryable: false,
    });
    this.name = 'AbortError';
  }
}

/**
 * Authentication failed (401).
 */
export class UnauthorizedError extends JustStorageError {
  constructor(message: string, requestId?: string) {
    super({
      message,
      code: ErrorCode.Unauthorized,
      status: 401,
      ...(requestId ? { requestId } : {}),
      retryable: false,
    });
    this.name = 'UnauthorizedError';
  }
}

/**
 * Permission denied (403).
 */
export class ForbiddenError extends JustStorageError {
  constructor(message: string, requestId?: string) {
    super({
      message,
      code: ErrorCode.Forbidden,
      status: 403,
      ...(requestId ? { requestId } : {}),
      retryable: false,
    });
    this.name = 'ForbiddenError';
  }
}

/**
 * Resource not found (404).
 */
export class NotFoundError extends JustStorageError {
  constructor(message: string, requestId?: string) {
    super({
      message,
      code: ErrorCode.NotFound,
      status: 404,
      ...(requestId ? { requestId } : {}),
      retryable: false,
    });
    this.name = 'NotFoundError';
  }
}

/**
 * Conflict (409) - often indicates duplicate resource.
 */
export class ConflictError extends JustStorageError {
  constructor(message: string, requestId?: string) {
    super({
      message,
      code: ErrorCode.Conflict,
      status: 409,
      ...(requestId ? { requestId } : {}),
      retryable: false,
    });
    this.name = 'ConflictError';
  }
}

/**
 * Too many requests (429).
 */
export class TooManyRequestsError extends JustStorageError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number, requestId?: string) {
    super({
      message,
      code: ErrorCode.TooManyRequests,
      status: 429,
      ...(requestId ? { requestId } : {}),
      retryable: true,
      ...(retryAfter !== undefined ? { context: { retryAfter } } : {}),
    });
    this.name = 'TooManyRequestsError';
    if (retryAfter !== undefined) this.retryAfter = retryAfter;
  }
}

/**
 * Server error (5xx).
 */
export class ServerError extends JustStorageError {
  constructor(message: string, status: number, requestId?: string) {
    super({
      message,
      code: ErrorCode.InternalServerError,
      status,
      ...(requestId ? { requestId } : {}),
      retryable: true,
    });
    this.name = 'ServerError';
  }
}

/**
 * Service unavailable (503).
 */
export class ServiceUnavailableError extends JustStorageError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number, requestId?: string) {
    super({
      message,
      code: ErrorCode.ServiceUnavailable,
      status: 503,
      ...(requestId ? { requestId } : {}),
      retryable: true,
      ...(retryAfter !== undefined ? { context: { retryAfter } } : {}),
    });
    this.name = 'ServiceUnavailableError';
    if (retryAfter !== undefined) this.retryAfter = retryAfter;
  }
}

/**
 * Invalid client configuration.
 */
export class ConfigurationError extends JustStorageError {
  constructor(message: string) {
    super({
      message,
      code: ErrorCode.InvalidConfiguration,
      retryable: false,
    });
    this.name = 'ConfigurationError';
  }
}

/**
 * Validation error for request parameters.
 */
export class ValidationError extends JustStorageError {
  constructor(message: string, field?: string) {
    super({
      message,
      code: ErrorCode.ValidationError,
      retryable: false,
      ...(field ? { context: { field } } : {}),
    });
    this.name = 'ValidationError';
  }
}

/**
 * Streaming operation error.
 */
export class StreamError extends JustStorageError {
  constructor(message: string, cause?: Error) {
    super({
      message,
      code: ErrorCode.StreamError,
      retryable: false,
      ...(cause ? { cause } : {}),
    });
    this.name = 'StreamError';
  }
}

/**
 * Checksum verification failed.
 */
export class ChecksumMismatchError extends JustStorageError {
  constructor(expected: string, actual: string) {
    super({
      message: `Checksum mismatch: expected ${expected}, got ${actual}`,
      code: ErrorCode.ChecksumMismatch,
      retryable: false,
      context: { expected, actual },
    });
    this.name = 'ChecksumMismatchError';
  }
}

/**
 * Parse Retry-After header (in seconds or HTTP date).
 */
export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;

  // Try parsing as seconds
  const seconds = parseInt(value, 10);
  if (!isNaN(seconds)) {
    return seconds * 1000; // Convert to milliseconds
  }

  // Try parsing as HTTP date
  const date = new Date(value);
  if (!isNaN(date.getTime())) {
    return Math.max(0, date.getTime() - Date.now());
  }

  return undefined;
}

/**
 * Determine if an HTTP status code is retryable.
 */
export function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 503 || status >= 500;
}

/**
 * Convert HTTP response to appropriate error.
 */
export async function createErrorFromResponse(
  response: Response,
  method: string,
  endpoint: string,
): Promise<JustStorageError> {
  const status = response.status;
  const requestId = response.headers.get('x-request-id') ?? undefined;

  let message = `HTTP ${status}: ${response.statusText}`;

  // Try to extract error message from response body
  try {
    const contentType = response.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      const body = (await response.json()) as { error?: string; message?: string };
      message = body.error ?? body.message ?? message;
    } else {
      const text = await response.text();
      if (text.length > 0 && text.length < 200) {
        message = text;
      }
    }
  } catch {
    // Ignore parsing errors
  }

  // Map status codes to error types
  switch (status) {
    case 401:
      return new UnauthorizedError(message, requestId);
    case 403:
      return new ForbiddenError(message, requestId);
    case 404:
      return new NotFoundError(message, requestId);
    case 409:
      return new ConflictError(message, requestId);
    case 429: {
      const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
      return new TooManyRequestsError(message, retryAfter, requestId);
    }
    case 503: {
      const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
      return new ServiceUnavailableError(message, retryAfter, requestId);
    }
    default:
      if (status >= 500) {
        return new ServerError(message, status, requestId);
      }
      return new JustStorageError({
        message,
        code: ErrorCode.Unknown,
        status,
        ...(requestId ? { requestId } : {}),
        retryable: false,
        method,
        endpoint,
      });
  }
}
