/**
 * Storage class tier for objects.
 */
export enum StorageClass {
  /** Hot storage - NVMe-backed for frequently accessed data */
  Hot = 'hot',
  /** Cold storage - HDD-backed for archival data */
  Cold = 'cold',
}

/**
 * Object status in the storage lifecycle.
 */
export enum ObjectStatus {
  /** Object is being written */
  Writing = 'WRITING',
  /** Object has been committed and is available */
  Committed = 'COMMITTED',
  /** Object is being deleted */
  Deleting = 'DELETING',
  /** Object has been deleted */
  Deleted = 'DELETED',
}

/**
 * Authentication type for the client.
 */
export enum AuthType {
  /** No authentication (for development) */
  None = 'none',
  /** JWT Bearer token authentication */
  Bearer = 'bearer',
  /** API Key authentication */
  ApiKey = 'apikey',
}

/**
 * Stored object metadata.
 */
export interface StoredObject {
  /** Unique object identifier */
  id: string;
  /** Object namespace */
  namespace: string;
  /** Tenant identifier */
  tenant_id: string;
  /** Optional user-defined key */
  key?: string | undefined;
  /** Current status of the object */
  status: ObjectStatus;
  /** Storage class tier */
  storage_class: StorageClass;
  /** Content hash (SHA-256) */
  content_hash?: string | undefined;
  /** Size in bytes */
  size_bytes?: number | undefined;
  /** Content type (MIME type) */
  content_type?: string | undefined;
  /** Custom metadata */
  metadata: Record<string, unknown>;
  /** Creation timestamp (ISO 8601) */
  created_at: Date;
  /** Last update timestamp (ISO 8601) */
  updated_at: Date;
}

/**
 * Paginated list response.
 */
export interface ListResponse {
  /** Array of objects */
  objects: StoredObject[];
  /** Total count matching criteria */
  total: number;
  /** Number of results per page */
  limit: number;
  /** Current offset */
  offset: number;
}

/**
 * Options for uploading an object.
 */
export interface UploadOptions {
  /** Object namespace */
  namespace: string;
  /** Tenant identifier */
  tenantId: string;
  /** Optional user-defined key */
  key?: string;
  /** Storage class (default: Hot) */
  storageClass?: StorageClass;
  /** Content type (MIME type) */
  contentType?: string;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

/**
 * Options for downloading an object.
 */
export interface DownloadOptions {
  /** Object ID to download */
  objectId: string;
  /** Tenant identifier */
  tenantId: string;
  /** Optional byte range (e.g., 'bytes=0-1023') */
  range?: string;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

/**
 * Options for downloading by key.
 */
export interface DownloadByKeyOptions {
  /** Object namespace */
  namespace: string;
  /** Tenant identifier */
  tenantId: string;
  /** User-defined key */
  key: string;
  /** Optional byte range */
  range?: string;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

/**
 * Options for listing objects.
 */
export interface ListOptions {
  /** Object namespace */
  namespace: string;
  /** Tenant identifier */
  tenantId: string;
  /** Maximum number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

/**
 * Options for deleting an object.
 */
export interface DeleteOptions {
  /** Object ID to delete */
  objectId: string;
  /** Tenant identifier */
  tenantId: string;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}
/**
 * Health check response.
 */
export interface HealthResponse {
  /** Health status */
  status: string;
  /** Service name */
  service?: string | undefined;
  /** Service version */
  version?: string | undefined;
  /** Timestamp */
  timestamp?: string | undefined;
  /** Response time in milliseconds */
  response_time_ms?: number | undefined;
  /** Uptime in seconds */
  uptime_seconds?: number | undefined;
  /** Security checks */
  security?: unknown;
}

/**
 * Readiness check response.
 */
export interface ReadinessResponse {
  /** Readiness status */
  status: string;
  /** Service name */
  service?: string | undefined;
  /** Database status */
  database?: string | undefined;
  /** Error message if not ready */
  error?: string | undefined;
  /** Timestamp */
  timestamp?: string | undefined;
  /** Response time in milliseconds */
  response_time_ms?: number | undefined;
  /** Health checks details */
  checks?: unknown;
  /** Security checks */
  security?: unknown;
  /** Issues encountered */
  issues?: unknown[] | undefined;
}

/**
 * Result of a batch delete operation.
 */
export interface BatchDeleteResult {
  /** Successfully deleted object IDs */
  succeeded: string[];
  /** Failed deletions with error messages */
  failed: Array<{ objectId: string; error: string }>;
  /** Total attempted */
  total: number;
}
/**
 * Download response with metadata.
 */
export interface DownloadResponse {
  /** Readable stream of object data */
  stream: ReadableStream<Uint8Array>;
  /** Object metadata */
  metadata: DownloadMetadata;
}

/**
 * Metadata about a downloaded object.
 */
export interface DownloadMetadata {
  /** Object ID */
  objectId: string;
  /** Content hash (SHA-256) */
  contentHash?: string | undefined;
  /** Size in bytes */
  sizeBytes?: number | undefined;
  /** Content type */
  contentType?: string | undefined;
  /** HTTP ETag */
  etag?: string | undefined;
}

/**
 * Health check response.
 */
export interface HealthResponse {
  /** Service status */
  status: string;
  /** Service name */
  service?: string;
  /** Service version */
  version?: string;
}

/**
 * Readiness check response.
 */
export interface ReadinessResponse {
  /** Overall status */
  status: string;
  /** Service name */
  service?: string;
  /** Database status */
  database?: string;
  /** Error message if not ready */
  error?: string;
}

/**
 * Transport configuration for HTTP client.
 */
export interface TransportConfig {
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Connect timeout in milliseconds */
  connectTimeout?: number;
  /** Keep-alive timeout in milliseconds */
  keepAliveTimeout?: number;
  /** Maximum connections per origin */
  maxConnections?: number;
  /** Enable keep-alive (default: true) */
  keepAlive?: boolean;
  /** HTTP proxy URL */
  proxy?: string;
  /** Custom headers to include in all requests */
  headers?: Record<string, string>;
}

/**
 * Retry configuration.
 */
export interface RetryConfig {
  /** Maximum number of retry attempts (default: 3) */
  maxRetries?: number;
  /** Initial retry delay in milliseconds (default: 100) */
  initialDelay?: number;
  /** Maximum retry delay in milliseconds (default: 10000) */
  maxDelay?: number;
  /** Backoff multiplier (default: 2) */
  backoffMultiplier?: number;
  /** Enable jitter (default: true) */
  jitter?: boolean;
  /** Custom retry condition function */
  shouldRetry?: (error: Error, attempt: number) => boolean;
}

/**
 * Client configuration options.
 */
export interface ClientConfig {
  /** Base URL of the JustStorage service */
  endpoint: string;
  /** Authentication token (JWT or API key) */
  token?: string;
  /** Authentication type */
  authType?: AuthType;
  /** Transport configuration */
  transport?: TransportConfig;
  /** Retry configuration */
  retry?: RetryConfig;
  /** User agent string */
  userAgent?: string;
}

/**
 * Multipart upload configuration.
 */
export interface MultipartConfig {
  /** Part size in bytes (minimum 5MB for S3 compatibility) */
  partSize?: number;
  /** Maximum concurrent uploads */
  concurrency?: number;
  /** Enable resumable uploads */
  resumable?: boolean;
}

/**
 * Search request with filters and pagination.
 */
export interface SearchRequest {
  namespace: string;
  tenantId: string;
  query?: string;
  keyContains?: string;
  contentType?: string;
  storageClass?: StorageClass;
  sizeRange?: { min?: number; max?: number };
  limit?: number;
  offset?: number;
  /** Optional abort signal for cancellations */
  signal?: AbortSignal;
}

/**
 * Search response with objects and pagination metadata.
 */
export interface SearchResponse {
  objects: StoredObject[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * API key permissions
 */
export interface ApiKeyPermissions {
  read: boolean;
  write: boolean;
  delete: boolean;
  admin: boolean;
}

/**
 * Create API key request
 */
export interface CreateApiKeyRequest {
  name: string;
  description?: string;
  permissions?: ApiKeyPermissions;
  expiresAt?: string | Date;
}

/**
 * Update API key request
 */
export interface UpdateApiKeyRequest {
  name?: string;
  description?: string;
  permissions?: ApiKeyPermissions;
  isActive?: boolean;
  expiresAt?: string | Date;
}

/**
 * API key DTO returned by the server
 */
export interface ApiKeyDto {
  id: string;
  tenant_id: string;
  name: string;
  description?: string | undefined;
  permissions: ApiKeyPermissions;
  is_active: boolean;
  expires_at?: string | undefined;
  created_at?: string | undefined;
  updated_at?: string | undefined;
  last_used_at?: string | undefined;
}

export interface ApiKeyListResponse {
  api_keys: ApiKeyDto[];
  total: number;
}
