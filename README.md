# JustStorage Node.js SDK

Node.js client library for [JustStorage](https://github.com/Glowing-Pixels-UG/just_storage) object storage.

## Installation

```bash
npm install @just-storage/node-sdk
```

Requires Node.js 24 or later.

## Usage

```typescript
import { StorageClient, AuthType } from '@just-storage/node-sdk';

const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: process.env.JUST_STORAGE_TOKEN,
  authType: AuthType.Bearer,
});
```

### Upload a file

Note: The SDK sends upload parameters as query parameters as required by the server API (`?namespace=...&tenant_id=...`). Metadata is included as a header (`X-Metadata`) for future server support.

```typescript
import { createReadStream } from 'node:fs';

const stream = createReadStream('./file.bin');
const object = await client.objects.upload(stream, {
  namespace: 'models',
  tenantId: 'tenant-123',
  key: 'my-file',
  metadata: { project: 'alpha' },
});

console.log('Object ID:', object.id);
```

You can also upload from a buffer:

```typescript
const buffer = Buffer.from('hello world');
await client.objects.upload(buffer, {
  namespace: 'models',
  tenantId: 'tenant-123',
});
```

### Download a file

```typescript
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

const { stream, metadata } = await client.objects.download({
  objectId: 'obj_abc123',
  tenantId: 'tenant-123',
});

await pipeline(stream, createWriteStream('./downloaded.bin'));
```

Or download by key:

```typescript
const { stream } = await client.objects.downloadByKey({
  namespace: 'models',
  tenantId: 'tenant-123',
  key: 'my-file',
});
```

### List objects

```typescript
const response = await client.objects.list({
  namespace: 'models',
  tenantId: 'tenant-123',
  limit: 50,
});

console.log(`Found ${response.total} objects`);
response.objects.forEach(obj => {
  console.log(obj.id, obj.key);
});
```

Or use async iteration to handle pagination automatically:

```typescript
for await (const obj of client.objects.listAll({
  namespace: 'models',
  tenantId: 'tenant-123',
})) {
  console.log(obj.id);
}
```

### Delete an object

```typescript
await client.objects.delete({
  objectId: 'obj_abc123',
  tenantId: 'tenant-123',
});
```

### Batch delete

```typescript
const result = await client.objects.batchDelete(['obj_1','obj_2'], 'tenant-123', { concurrency: 5 });
console.log(result.succeeded.length, result.failed.length);
```

### Health & readiness

```typescript
const health = await client.health();
console.log(health.status, health.version);

const readiness = await client.readiness();
console.log(readiness.status, readiness.database);
```

## Authentication

### Bearer token (JWT)

```typescript
const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  authType: AuthType.Bearer,
});
```

### API key

```typescript
const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: 'your-api-key',
  authType: AuthType.ApiKey,
});
```

## Configuration

### Timeouts

```typescript
const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: 'your-token',
  transport: {
    timeout: 60000,           // Overall request timeout
    connectTimeout: 10000,    // Connection timeout
  },
});
```

### Retry behavior

The client automatically retries failed requests with exponential backoff. You can customize this:

```typescript
const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: 'your-token',
  retry: {
    maxRetries: 3,
    initialDelay: 100,
    maxDelay: 10000,
    backoffMultiplier: 2,
  },
});
```

## Error handling

All errors thrown by the SDK inherit from `JustStorageError`:

```typescript
import { NotFoundError, UnauthorizedError } from '@just-storage/node-sdk';

try {
  await client.objects.download({
    objectId: 'missing',
    tenantId: 'tenant-123',
  });
} catch (error) {
  if (error instanceof NotFoundError) {
    console.error('Object not found:', error.requestId);
  } else if (error instanceof UnauthorizedError) {
    console.error('Authentication failed');
  }
}
```

Error types:

- `NetworkError` - Connection failures, DNS errors
- `TimeoutError` - Request timed out
- `UnauthorizedError` - Invalid or missing credentials
- `ForbiddenError` - Insufficient permissions
- `NotFoundError` - Object doesn't exist
- `TooManyRequestsError` - Rate limited
- `ServerError` - 5xx server errors

Every error includes:

- `code` - Machine-readable error code
- `message` - Human-readable description
- `status` - HTTP status code (when applicable)
- `requestId` - Server request ID for debugging
- `retryable` - Whether retrying might succeed

## Runtime validation with Zod v4

[Zod](https://zod.dev) provides runtime schema validation for TypeScript. While TypeScript ensures compile-time type safety, Zod validates actual runtime values from server responses, user inputs, or external APIs. This prevents malformed data from causing runtime errors and provides clear diagnostics when validation fails.

### Should you add Zod?

**Pros:**

- **Runtime guarantees** - Validates server responses before your code uses them. Catches API changes, corrupted data, and unexpected nulls early.
- **Type alignment** - Schemas become the single source of truth. Use `z.infer<typeof Schema>` to derive TypeScript types automatically.
- **Excellent errors** - Detailed, path-specific error messages (e.g., "Expected string at response.objects[2].key, received null").
- **Zero dependencies** - Zod v4 is 2kb gzipped, works in Node and browsers, no external deps.
- **Ecosystem** - Generate JSON Schema, OpenAPI specs, or form validators from the same schemas.

**Cons:**

- **Runtime cost** - Parsing every response adds CPU time and latency. Measure impact before enabling everywhere.
- **Maintenance burden** - Schemas must stay in sync with API changes. Breaking changes require schema updates.
- **Bundle size** - Adds ~2kb minimum. Use [Zod Mini](https://zod.dev/packages/mini) if targeting browsers with strict size limits (can reduce by 64% for simple schemas).

### When to validate

- **Always validate:** Responses from list/download/upload operations, error bodies, health checks.
- **Skip validation:** Internal data structures, values you control, hot paths in production (make it configurable).
- **Development vs production:** Use `parse()` in dev/test (throws on failure), `safeParse()` in production (returns result object).

### Key Zod v4 features for this SDK

#### Coercion

Automatically convert types during parsing. Useful when APIs return numeric strings or date strings:

```typescript
import { z } from 'zod';

const ObjectMetadataSchema = z.object({
  size_bytes: z.coerce.number(),        // "12345" → 12345
  created_at: z.coerce.date(),          // "2026-01-26T10:00:00Z" → Date object
  archived: z.coerce.boolean(),         // "true" → true
});

// Server returns { size_bytes: "12345", created_at: "2026-01-26T10:00:00Z", archived: "false" }
const result = ObjectMetadataSchema.parse(rawResponse);
// result = { size_bytes: 12345, created_at: Date(...), archived: false }
```

#### Preprocess

Transform data before validation. Handle legacy formats or normalize inputs:

```typescript
const NormalizedKeySchema = z.preprocess(
  (val) => typeof val === 'string' ? val.trim().toLowerCase() : val,
  z.string().min(1).max(255)
);

NormalizedKeySchema.parse('  My-File.TXT  '); // → "my-file.txt"
```

#### Codecs (new in v4)

Bidirectional transforms (encode + decode). Useful for serialization layers:

```typescript
const DateCodec = z.codec({
  decode: (val: string) => new Date(val),
  encode: (date: Date) => date.toISOString(),
  schema: z.string().datetime(),
});

// Decode from API
const date = DateCodec.parse('2026-01-26T10:00:00Z'); // Date object

// Encode for API
const isoString = DateCodec.encode(new Date()); // "2026-01-26T10:00:00Z"
```

Example base64 codec for binary metadata:

```typescript
const Base64Codec = z.codec({
  decode: (val: string) => Buffer.from(val, 'base64'),
  encode: (buf: Buffer) => buf.toString('base64'),
  schema: z.string(),
});
```

#### Transforms

One-way transformations after validation:

```typescript
const StoredObjectSchema = z.object({
  id: z.string(),
  namespace: z.string(),
  key: z.string().optional(),
  size_bytes: z.number().optional(),
}).transform((obj) => ({
  ...obj,
  displaySize: obj.size_bytes ? `${(obj.size_bytes / 1024).toFixed(2)} KB` : 'unknown',
}));

// Result includes computed displaySize field
```

#### Refinements

Custom validation logic with detailed error messages:

```typescript
const UploadOptionsSchema = z.object({
  namespace: z.string().min(1),
  key: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).refine(
  (data) => {
    // Metadata keys must be alphanumeric or underscores
    if (!data.metadata) return true;
    return Object.keys(data.metadata).every(k => /^[a-zA-Z0-9_]+$/.test(k));
  },
  { message: 'Metadata keys must contain only alphanumeric characters and underscores' }
);
```

For multiple errors, use `superRefine`:

```typescript
const UploadOptionsSchema = z.object({
  namespace: z.string(),
  key: z.string().optional(),
  size: z.number().optional(),
}).superRefine((data, ctx) => {
  if (data.size && data.size > 10_000_000_000) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'File size exceeds 10GB limit',
      path: ['size'],
    });
  }
  if (data.key && data.key.includes('..')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Key cannot contain ".." sequences',
      path: ['key'],
    });
  }
});
```

#### Discriminated unions

Type-safe handling of polymorphic responses:

```typescript
const ApiResponseSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('success'),
    data: z.object({
      id: z.string(),
      namespace: z.string(),
    }),
  }),
  z.object({
    status: z.literal('error'),
    error: z.object({
      code: z.string(),
      message: z.string(),
    }),
  }),
]);

const response = ApiResponseSchema.parse(apiResponse);

if (response.status === 'success') {
  console.log(response.data.id); // TypeScript knows data exists
} else {
  console.error(response.error.message); // TypeScript knows error exists
}
```

#### Async validation

Use `parseAsync` or `safeParseAsync` for async refinements (e.g., checking if a namespace exists):

```typescript
const NamespaceSchema = z.string().refine(
  async (ns) => {
    const exists = await checkNamespaceExists(ns);
    return exists;
  },
  { message: 'Namespace does not exist' }
);

await NamespaceSchema.parseAsync('my-namespace');
```

### Integration patterns

#### Schema organization

Create a dedicated schemas directory:

```
src/
  schemas/
    stored-object.ts      # StoredObjectSchema
    list-response.ts      # ListResponseSchema
    errors.ts             # ApiErrorSchema
    health.ts             # HealthResponseSchema
    index.ts              # Export all schemas
```

#### Validation helpers

Wrap Zod in utility functions for consistent error handling:

```typescript
// src/validation/validate.ts
import { z } from 'zod';
import { ValidationError } from '../errors';

export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(
      `Validation failed: ${result.error.message}`,
      { zodError: result.error }
    );
  }
  return result.data;
}

export function validateSafe<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: z.ZodError } {
  return schema.safeParse(data);
}
```

#### Configuration flags

Make validation opt-in/opt-out:

```typescript
// In ClientConfig
interface ClientConfig {
  endpoint: string;
  token: string;
  validation?: {
    responses?: boolean;   // Validate API responses (default: true in dev, false in prod)
    inputs?: boolean;      // Validate user-provided options (default: true)
  };
}

// Usage
const client = new StorageClient({
  endpoint: 'http://localhost:8080',
  token: 'token',
  validation: {
    responses: process.env.NODE_ENV === 'development',
    inputs: true,
  },
});
```

### Zod vs Zod Mini

[Zod Mini](https://zod.dev/packages/mini) is a tree-shakable variant optimized for bundle size. Use it if you ship client-side code with strict size requirements.

**Zod (regular):**

- Method-based API: `z.string().min(5).max(100)`
- ~2kb gzipped minimum
- Full feature set
- Best for Node.js servers or apps without size constraints

**Zod Mini:**

- Function-based API: `z.string({ minLength: 5, maxLength: 100 })`
- ~700 bytes gzipped for simple schemas (64% reduction)
- Tree-shakable: only bundle what you use
- Best for browser bundles, especially if only using basic validations

**Decision guide:**

- Use **Zod** (regular) for Node.js SDKs or if using advanced features (transforms, discriminated unions, async refinements)
- Use **Zod Mini** for browser-side SDKs where every kilobyte matters and you only need basic string/number/object validation

### Performance considerations

- **Benchmark first:** Run `npm run bench` before and after adding validation. Measure latency impact on hot paths (list operations, downloads).
- **Selective validation:** Only validate critical boundaries (API responses, user inputs). Skip internal data.
- **Cache schemas:** Parse schemas once at module load, not per request.
- **Use safeParse in production:** Avoid try/catch overhead. Handle errors explicitly.

Example benchmark structure:

```typescript
// benches/validation_bench.ts
import { Bench } from 'tinybench';
import { StoredObjectSchema } from '../src/schemas';

const bench = new Bench();

const sampleResponse = { id: 'obj_123', namespace: 'ns', tenant_id: 't1', key: 'file', status: 'active', storage_class: 'hot' };

bench
  .add('with validation', () => {
    StoredObjectSchema.parse(sampleResponse);
  })
  .add('without validation', () => {
    // Just use the raw response
    const obj = sampleResponse;
  });

await bench.run();
console.table(bench.table());
```

### Error formatting

Use `z.treeifyError` for readable error logs:

```typescript
import { z } from 'zod';

const result = schema.safeParse(data);
if (!result.success) {
  console.error('Validation error:', z.treeifyError(result.error));
}
```

### Advanced example: Real-world upload validation

```typescript
import { z } from 'zod';

// Codec for serializing metadata
const MetadataCodec = z.codec({
  decode: (val: string) => JSON.parse(val),
  encode: (obj: Record<string, any>) => JSON.stringify(obj),
  schema: z.record(z.string(), z.any()),
});

// Upload options schema with refinements
const UploadOptionsSchema = z.object({
  namespace: z.string().min(1).max(255),
  tenantId: z.string().min(1),
  key: z.string().min(1).max(1024).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  storageClass: z.enum(['hot', 'cold']).optional(),
}).superRefine((data, ctx) => {
  // Validate metadata keys
  if (data.metadata) {
    for (const key of Object.keys(data.metadata)) {
      if (!/^[a-zA-Z0-9_-]+$/.test(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid metadata key: ${key}. Use only alphanumeric, hyphen, and underscore.`,
          path: ['metadata', key],
        });
      }
    }
    // Validate serialized size
    const serialized = JSON.stringify(data.metadata);
    if (serialized.length > 10_000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Metadata exceeds 10KB when serialized',
        path: ['metadata'],
      });
    }
  }
});

// Response schema with transforms
const StoredObjectSchema = z.object({
  id: z.string(),
  namespace: z.string(),
  tenant_id: z.string(),
  key: z.string().optional(),
  status: z.enum(['active', 'archived', 'deleted']),
  storage_class: z.enum(['hot', 'cold']),
  size_bytes: z.coerce.number().optional(),
  created_at: z.coerce.date().optional(),
}).transform((obj) => ({
  ...obj,
  isActive: obj.status === 'active',
  sizeKB: obj.size_bytes ? Math.round(obj.size_bytes / 1024) : null,
}));

// Usage in client
async upload(stream: ReadableStream, options: unknown) {
  const validatedOptions = UploadOptionsSchema.parse(options);

  const headers: Record<string, string> = {
    'X-Namespace': validatedOptions.namespace,
    'X-Tenant-ID': validatedOptions.tenantId,
  };

  if (validatedOptions.metadata) {
    headers['X-Metadata'] = MetadataCodec.encode(validatedOptions.metadata);
  }

  const response = await fetch(`${this.endpoint}/v1/objects`, {
    method: 'POST',
    headers,
    body: stream,
  });

  const json = await response.json();
  return StoredObjectSchema.parse(json); // Returns transformed object
}
```

### Next steps

If you decide to add Zod:

1. **Install:** `npm install zod` (or `npm install @zod/mini` for browser builds)
2. **Create schemas:** Start with `StoredObject`, `ListResponse`, and `ApiError` in `src/schemas/`
3. **Add config flags:** Extend `ClientConfig` with `validation: { responses, inputs }`
4. **Validate selectively:** Wrap fetch calls with schema parsing
5. **Test:** Write unit tests for each schema (valid/invalid cases) and integration tests with mocked responses
6. **Benchmark:** Measure latency impact with `tinybench` or similar

See [Zod documentation](https://zod.dev) for complete API reference and migration guide from v3.

## Advanced usage

### Cancellation

Use `AbortController` to cancel requests:

```typescript
const controller = new AbortController();
setTimeout(() => controller.abort(), 5000);

await client.objects.upload(stream, {
  namespace: 'models',
  tenantId: 'tenant-123',
  signal: controller.signal,
});
```

### Range requests

Download part of a file:

```typescript
const { stream } = await client.objects.download({
  objectId: 'obj_abc123',
  tenantId: 'tenant-123',
  range: 'bytes=0-1048575', // First MB
});
```

### Custom metadata

```typescript
await client.objects.upload(stream, {
  namespace: 'models',
  tenantId: 'tenant-123',
  metadata: {
    version: '1.0',
    checksum: 'sha256:abc...',
  },
});
```

### Storage classes

```typescript
import { StorageClass } from '@just-storage/node-sdk';

await client.objects.upload(stream, {
  namespace: 'models',
  tenantId: 'tenant-123',
  storageClass: StorageClass.Cold, // or StorageClass.Hot
});
```

## Examples

See the [examples directory](./examples) for more:

- [basic-usage.ts](./examples/basic-usage.ts) - Common operations
- [streaming.ts](./examples/streaming.ts) - Large file handling
- [error-handling.ts](./examples/error-handling.ts) - Error scenarios

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build
npm run build

# Lint
npm run lint
```

## License

MIT
