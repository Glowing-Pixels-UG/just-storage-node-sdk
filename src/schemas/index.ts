/**
 * Central exports for all Zod schemas.
 * Use these schemas for runtime validation of API requests and responses.
 *
 * NOTE: This module exports ONLY schemas, not types.
 * Import types from '../types.js' instead to keep Zod optional.
 * This prevents Zod from leaking into your .d.ts files.
 */

// Base schemas
export { ObjectStatusSchema } from './object-status.js';
export { StorageClassSchema } from './storage-class.js';

// Codecs for bidirectional type-safe encoding/decoding
export { IsoDatetimeCodec } from './stored-object.js';

// Response schemas
export { ApiErrorDiscriminatedSchema, ApiErrorSchema } from './api-error.js';

// API keys
export {
  ApiKeyDtoSchema,
  ApiKeyListResponseSchema,
  ApiKeyPermissionsSchema,
  CreateApiKeyCodec,
  CreateApiKeyInputSchema,
  CreateApiKeyRequestSchema,
  UpdateApiKeyCodec,
  UpdateApiKeyInputSchema,
  UpdateApiKeyRequestSchema,
} from './api-key.js';
export { DownloadMetadataEnhancedSchema, DownloadMetadataSchema } from './download-metadata.js';
export {
  HealthResponseSchema,
  HealthResponseValidatedSchema,
  ReadinessResponseSchema,
} from './health-response.js';
export { ListResponseSchema, ListResponseValidatedSchema } from './list-response.js';
export { StoredObjectEnhancedSchema, StoredObjectSchema } from './stored-object.js';

// Request/options schemas
export { DeleteOptionsSchema } from './delete-options.js';
export {
  DownloadByKeyOptionsSchema,
  DownloadOptionsEnhancedSchema,
  DownloadOptionsSchema,
} from './download-options.js';
export { ListOptionsNormalizedSchema, ListOptionsSchema } from './list-options.js';
export {
  MetadataCodec,
  UploadOptionsCodec,
  UploadOptionsNormalizedSchema,
  UploadOptionsSchema,
  UploadOptionsWireSchema,
} from './upload-options.js';

// Search
export {
  SearchRequestCodec,
  SearchRequestSchema,
  SearchRequestWireSchema,
  SizeRangeSchema,
} from './search-request.js';
export { SearchResponseSchema, SearchResponseValidatedSchema } from './search-response.js';
