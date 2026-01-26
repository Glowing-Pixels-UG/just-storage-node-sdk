import type { Readable } from 'node:stream';
import { expectAssignable } from 'tsd';

// Import types from the built package (dist/index.d.ts)
// tsd tests the published type definitions, not the source
import type { StorageClient, StoredObject } from '..';

declare const client: StorageClient;
declare const uint8: Uint8Array;
declare const nodeReadable: Readable;
declare const webStream: ReadableStream<Uint8Array>;
declare const abortSignal: AbortSignal;

// upload accepts Uint8Array, Node Readable, and Web ReadableStream
expectAssignable<Promise<StoredObject>>(
  client.objects.upload(uint8, { namespace: 'ns', tenantId: 't' }),
);
expectAssignable<Promise<StoredObject>>(
  client.objects.upload(nodeReadable, { namespace: 'ns', tenantId: 't' }),
);
expectAssignable<Promise<StoredObject>>(
  client.objects.upload(webStream, { namespace: 'ns', tenantId: 't' }),
);

// upload options allow calculateChecksum and optional signal
expectAssignable<Promise<StoredObject>>(
  client.objects.upload(uint8, { namespace: 'ns', tenantId: 't', calculateChecksum: true }),
);
expectAssignable<Promise<StoredObject>>(
  client.objects.upload(uint8, { namespace: 'ns', tenantId: 't', signal: abortSignal }),
);

// download returns stream + metadata
expectAssignable<Promise<{ stream: ReadableStream<Uint8Array>; metadata: unknown }>>(
  client.objects.download({ objectId: 'o', tenantId: 't' }),
);

// Ensure wrong options are rejected (should be compile-time errors)
// @ts-expect-error - invalid argument types (number is not allowed)
void client.objects.upload(123, { namespace: 'ns', tenantId: 't' });
// @ts-expect-error - invalid argument types (number is not allowed)
void client.objects.download({ objectId: 123, tenantId: 't' });
