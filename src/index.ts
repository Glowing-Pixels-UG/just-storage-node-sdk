/**
 * JustStorage Node.js SDK
 *
 * Modern TypeScript SDK for JustStorage object storage service.
 *
 * @packageDocumentation
 */

export { StorageClient } from './client.js';

export type {
  // Configuration
  ClientConfig,
  DeleteOptions,
  DownloadByKeyOptions,
  DownloadMetadata,
  DownloadOptions,
  DownloadResponse,
  HealthResponse,
  ListOptions,
  ListResponse,
  MultipartConfig,
  ReadinessResponse,
  RetryConfig,
  // Types
  StoredObject,
  TransportConfig,
  UploadOptions,
} from './types.js';

export {
  AuthType,
  ObjectStatus,
  // Enums
  StorageClass,
} from './types.js';

export {
  AbortError,
  ChecksumMismatchError,
  ConfigurationError,
  ConflictError,
  ErrorCode,
  ForbiddenError,
  // Errors
  JustStorageError,
  NetworkError,
  NotFoundError,
  ServerError,
  ServiceUnavailableError,
  StreamError,
  TimeoutError,
  TooManyRequestsError,
  UnauthorizedError,
  ValidationError,
} from './errors.js';

