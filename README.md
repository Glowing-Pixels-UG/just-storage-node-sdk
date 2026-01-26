# JustStorage — Node.js SDK (@just-storage/node-sdk)

A small, focused Node.js SDK for working with the JustStorage object storage
service.

Designed for production use: TypeScript-first, streaming APIs, and a small
runtime footprint.

- Package: `@just-storage/node-sdk`
- Node.js: >= 24
- License: MIT

## Key features

- Upload and download large objects with streams
- List with pagination and async iterators
- Streaming-friendly API and low-level control
- Optional runtime validation (peer: `zod`) — not required to use the SDK
- Small runtime footprint (uses `undici` for HTTP)

## Install

npm:

```bash
npm install @just-storage/node-sdk
```

pnpm:

```bash
pnpm add @just-storage/node-sdk
```

## Quick start

```js
import { StorageClient, AuthType } from '@just-storage/node-sdk';
import fs from 'node:fs';

const client = new StorageClient({
  endpoint: process.env.JUST_STORAGE_ENDPOINT ?? 'https://api.juststorage.example',
  token: process.env.JUST_STORAGE_TOKEN,
  authType: AuthType.Bearer,
});

// Upload from file stream
const stream = fs.createReadStream('./path/to/file.bin');
await client.objects.upload(stream, {
  tenantId: 'tenant-123',
  namespace: 'my-namespace',
  key: 'path/in/storage.bin',
  contentType: 'application/octet-stream',
});

await client.close();
```

Examples are available in the `examples/` folder and demonstrate common
flows such as upload, download (by ID or key), listing, and deletion.

## Configuration

- `endpoint` (string) — base URL for JustStorage API
- `token` (string) — Bearer or service token
- `authType` (enum) — authentication type (Bearer or other supported types)

See `src/types.ts` and `examples/` for full options.

## Runtime validation

The SDK optionally supports runtime validation via `zod` for consumers that
require runtime schema checks. `zod` is a peer dependency and remains
optional.

## Security and credentials

- Do not commit secrets or tokens to source control.
- Store secrets in environment variables or a secret manager.
- The SDK does not persist credentials to disk.

## Contributing

- Open a PR against `main`. Follow the `CHANGELOG` and `CONTRIBUTING.md` guidelines.
- Run tests and linters: `npm test`, `npm run lint`.

## Support & Issues

Report issues on GitHub: [issues](https://github.com/Glowing-Pixels-UG/just-storage-node-sdk/issues).

## License

MIT — see the `LICENSE` file.
