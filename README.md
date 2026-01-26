# JustStorage Node SDK

Modern TypeScript SDK for interacting with the JustStorage object storage service.

---

## Key points

- Minimal, focused client for common object-storage operations (upload, download, list, delete).
- Streaming-first API designed for large objects.
- Runtime validation using optional Zod schemas (Zod is a peer dependency and optional).
- Node.js >= 24 required.

---

## Install

```bash
npm install @just-storage/node-sdk
```

---

## Quick example (TypeScript)

```ts
import { StorageClient } from '@just-storage/node-sdk';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import fs from 'node:fs';

const client = new StorageClient({ endpoint: 'https://api.example.com', token: process.env.JS_TOKEN });

// Upload a buffer
const buffer = Buffer.from('hello world');
await client.objects.upload(buffer, { namespace: 'default', tenantId: 'acme' });

// Upload a Node stream
const rs = Readable.from(['chunk1', 'chunk2']);
await client.objects.upload(rs, { namespace: 'default', tenantId: 'acme', calculateChecksum: true });

// Download and save to file
const { stream, metadata } = await client.objects.download({ objectId: 'obj-id', tenantId: 'acme' });
const nodeStream = Readable.fromWeb(stream);
await pipeline(nodeStream, fs.createWriteStream('./download.bin'));

await client.close();
```

---

## API overview

- StorageClient(config)
  - Methods: `health()`, `readiness()`, `close()`, `destroy()`
  - Namespaces: `objects`, `apiKeys`

- objects namespace (type: `ObjectsAPI`)
  - `upload(data, options)` — upload Buffer, Node Readable, or Web ReadableStream. Options require `namespace` and `tenantId`. Optional `calculateChecksum` to verify integrity.
  - `download(options)` — download by object id. Returns `{ stream, metadata }` where `stream` is a `ReadableStream<Uint8Array>`.
  - `downloadByKey(options)` — download by `namespace`, `tenantId`, and `key`.
  - `list(options)` — list objects with `limit`/`offset`.
  - `listAll(options)` — async iterator over all matching objects.
  - `search(options)` / `textSearch(options)` — search endpoints.
  - `delete(options)` / `batchDelete(objectIds, tenantId, options)`

- apiKeys namespace (type: `ApiKeysAPI`)
  - `create(request)`, `list(opts)`, `get(id)`, `update(id, request)`, `delete(id)`

---

## Configuration

Client requires an `endpoint` and, unless `authType: 'none'`, a `token`.

ClientConfig highlights:

- `endpoint: string` — base URL of the service (required)
- `token?: string` — JWT or API key
- `authType?: 'bearer' | 'apikey' | 'none'` — defaults to `bearer`
- `transport?: TransportConfig` — `timeout`, `connectTimeout`, `keepAlive`, `maxConnections`, `headers`
- `retry?: RetryConfig` — `maxRetries`, `initialDelay`, `maxDelay`, `backoffMultiplier`, `jitter`, `shouldRetry`

---

## Error handling

- All SDK errors extend `JustStorageError` and expose a stable `code` (enum `ErrorCode`).
- Common errors: `NetworkError`, `TimeoutError`, `UnauthorizedError`, `NotFoundError`, `TooManyRequestsError`, `ServiceUnavailableError`, `ChecksumMismatchError`.
- Use `err instanceof JustStorageError` to inspect SDK-specific fields such as `status`, `requestId`, and `retryable`.

---

## Testing & development

- Build: `npm run build`
- Tests: `npm test` (uses Vitest)
- Lint & format: `npm run lint` / `npm run format`
- Typecheck: `npm run typecheck`

---

## Contributing & security

See `CONTRIBUTING.md` and `SECURITY.md` in the repository.

---

## Related projects

- Main repository: [Glowing-Pixels-UG/just-storage](https://github.com/Glowing-Pixels-UG/just-storage)
- SDKs:
  - Node: [just-storage-node-sdk](https://github.com/Glowing-Pixels-UG/just-storage-node-sdk)
  - Python: [just-storage-python-sdk](https://github.com/Glowing-Pixels-UG/just-storage-python-sdk)
  - Go: [just-storage-go-sdk](https://github.com/Glowing-Pixels-UG/just-storage-go-sdk)

---

## License

MIT
