# JustStorage Node SDK

A small, production-ready Node.js client for the JustStorage API.

## Features

- Upload/download/list/delete operations
- Streaming support for large objects
- TypeScript types and strict checking
- Authentication via JWT and API keys

## Install

```bash
npm install @glowing-pixels/just-storage
```

## Quick start

```js
import { StorageClient } from 'just-storage';

const client = new StorageClient({ endpoint: 'http://localhost:8080', token: process.env.JS_TOKEN });

// Upload
await client.objects.upload(stream, { namespace: 'models', tenantId: 'acme', key: 'example-model' });

// Download
const { stream: s } = await client.objects.download('object-id', 'acme');
```

## Docs & Contributing

See `CONTRIBUTING.md` for contribution guidelines and `SECURITY.md` for vulnerability reporting.

## License

MIT
