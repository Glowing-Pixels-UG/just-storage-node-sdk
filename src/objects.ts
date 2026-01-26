import { Readable } from 'node:stream';
import { z } from 'zod';
import { Sha256HashStream, sha256Hex } from './checksum.js';
import type { StorageClient } from './client.js';
import { ChecksumMismatchError } from './errors.js';
import {
  DeleteOptionsSchema,
  DownloadByKeyOptionsSchema,
  DownloadMetadataSchema,
  DownloadOptionsSchema,
  ListOptionsNormalizedSchema,
  ListResponseValidatedSchema,
  MetadataCodec,
  SearchRequestCodec,
  SearchRequestSchema,
  SearchResponseValidatedSchema,
  StoredObjectSchema,
  UploadOptionsNormalizedSchema,
} from './schemas/index.js';
import { BaseService } from './service.js';
import type {
  DeleteOptions,
  DownloadByKeyOptions,
  DownloadMetadata,
  DownloadOptions,
  ListOptions,
  ListResponse,
  StoredObject,
  UploadOptions,
} from './types.js';
import { validate } from './validation/index.js';

// Local helper types inferred from Zod schemas
type UploadOptionsValidated = z.infer<typeof UploadOptionsNormalizedSchema>;

export class ObjectsAPI extends BaseService {
  constructor(client: StorageClient) {
    super(client);
  }

  /**
   * Wait for a readable stream to be finished (end/finish or error).
   * Provides a clear Promise<void> wrapper so lint/type checks accept awaits.
   */
  private waitForStream(stream: Readable): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const onEnd = (): void => {
        cleanup();
        resolve();
      };
      const onFinish = (): void => {
        cleanup();
        resolve();
      };
      const onError = (err: unknown): void => {
        cleanup();
        reject(err as Error);
      };

      function cleanup(): void {
        try {
          stream.removeListener('end', onEnd);
        } catch {
          // ignore
        }
        try {
          stream.removeListener('finish', onFinish);
        } catch {
          // ignore
        }
        try {
          stream.removeListener('error', onError);
        } catch {
          // ignore
        }
      }

      stream.once('end', onEnd);
      stream.once('finish', onFinish);
      stream.once('error', onError);
    });
  }

  private buildQuery(params: Record<string, string | number | undefined>): string {
    const qp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) qp.set(k, String(v));
    }
    return qp.toString();
  }

  private prepareUpload(
    data: ReadableStream<Uint8Array> | Readable | Uint8Array,
    options: UploadOptions & { calculateChecksum?: boolean },
  ): {
    validated: UploadOptionsValidated;
    headers: Record<string, string>;
    body: ReadableStream<Uint8Array>;
    clientChecksum?: string | undefined;
    hashStreamRef?: Sha256HashStream | undefined;
  } {
    const validated = validate(UploadOptionsNormalizedSchema, options, 'upload options');

    const headers: Record<string, string> = {};
    let clientChecksum: string | undefined;
    let hashStreamRef: Sha256HashStream | undefined;
    let body: ReadableStream<Uint8Array>;

    if (data instanceof Uint8Array) {
      if (options.calculateChecksum) {
        clientChecksum = sha256Hex(data);
        headers['X-Client-Content-Hash'] = clientChecksum;
      }

      body = new ReadableStream({
        start(controller): void {
          controller.enqueue(data);
          controller.close();
        },
      });
    } else if (data instanceof Readable) {
      if (options.calculateChecksum) {
        const hashStream = new Sha256HashStream();
        hashStreamRef = hashStream;
        const passthrough = data.pipe(hashStream);
        body = Readable.toWeb(passthrough) as ReadableStream<Uint8Array>;
      } else {
        body = Readable.toWeb(data) as ReadableStream<Uint8Array>;
      }
    } else {
      if (options.calculateChecksum) {
        throw new Error('Checksum calculation is not supported for Web ReadableStream inputs');
      }
      body = data;
    }

    if (validated.contentType) headers['Content-Type'] = validated.contentType;
    if (validated.metadata) headers['X-Metadata'] = MetadataCodec.encode(validated.metadata);

    return { validated, headers, body, clientChecksum, hashStreamRef } as const;
  }

  async upload(
    data: ReadableStream<Uint8Array> | Readable | Uint8Array,
    options: UploadOptions & { calculateChecksum?: boolean },
  ): Promise<StoredObject> {
    const prepared = this.prepareUpload(data, options);
    const { validated, headers, body, hashStreamRef } = prepared;
    let clientChecksum = prepared.clientChecksum;

    const qp = new URLSearchParams(
      this.buildQuery({
        namespace: validated.namespace,
        tenant_id: validated.tenantId,
      }),
    );
    if (validated.key) qp.set('key', validated.key);
    if (validated.storageClass) qp.set('storage_class', String(validated.storageClass));
    const params = qp.toString();

    const requestOpts: Parameters<import('./client.js').StorageClient['executeRequest']>[2] = {
      headers,
      body,
      skipRetry: true,
    };
    if (validated.signal) requestOpts.signal = validated.signal;

    const response = await this.client.executeRequest('POST', `/v1/objects?${params}`, requestOpts);

    const json: unknown = await response.json();

    if (hashStreamRef) {
      // Await the stream completion via a well-typed helper to avoid `await-thenable` false positives
      await this.waitForStream(hashStreamRef);
      // compute final digest
      const finalChecksum = hashStreamRef.digestHex();
      if (!clientChecksum) clientChecksum = finalChecksum;
    }

    const validatedResponse = validate(StoredObjectSchema, json, 'upload response');

    if (options.calculateChecksum && clientChecksum) {
      const serverHash = validatedResponse.content_hash ?? undefined;
      if (serverHash && serverHash !== clientChecksum) {
        throw new ChecksumMismatchError(clientChecksum, serverHash);
      }
    }

    return validatedResponse;
  }

  async download(
    options: DownloadOptions,
  ): Promise<{ stream: ReadableStream<Uint8Array>; metadata: DownloadMetadata }> {
    const validated = validate(DownloadOptionsSchema, options, 'download options');

    const params = this.buildQuery({ tenant_id: validated.tenantId });
    const headers: Record<string, string> = {};
    if (validated.range) headers['Range'] = validated.range;

    const requestOptions: { headers?: Record<string, string>; signal?: AbortSignal } = { headers };
    if (validated.signal) requestOptions.signal = validated.signal;

    const response = await this.requestStream(
      'GET',
      `/v1/objects/${validated.objectId}?${params}`,
      requestOptions,
    );

    const rawMeta = {
      objectId: validated.objectId,
      contentHash: response.headers.get('x-content-hash') ?? undefined,
      sizeBytes: response.headers.get('content-length')
        ? parseInt(response.headers.get('content-length') as string, 10)
        : undefined,
      contentType: response.headers.get('content-type') ?? undefined,
      etag: response.headers.get('etag') ?? undefined,
    };

    const metadata = validate(DownloadMetadataSchema, rawMeta, 'download metadata');

    return { stream: response.body as ReadableStream<Uint8Array>, metadata };
  }

  async downloadByKey(
    options: DownloadByKeyOptions,
  ): Promise<{ stream: ReadableStream<Uint8Array>; metadata: DownloadMetadata }> {
    const validated = validate(DownloadByKeyOptionsSchema, options, 'download by key options');

    const headers: Record<string, string> = {};
    if (validated.range) headers['Range'] = validated.range;

    const path = `/v1/objects/by-key/${validated.namespace}/${validated.tenantId}/${validated.key}`;

    const requestOptions: { headers?: Record<string, string>; signal?: AbortSignal } = { headers };
    if (validated.signal) requestOptions.signal = validated.signal;

    const response = await this.requestStream('GET', path, requestOptions);

    const rawMeta = {
      objectId: response.headers.get('x-object-id') ?? '',
      contentHash: response.headers.get('x-content-hash') ?? undefined,
      sizeBytes: response.headers.get('content-length')
        ? parseInt(response.headers.get('content-length') as string, 10)
        : undefined,
      contentType: response.headers.get('content-type') ?? undefined,
      etag: response.headers.get('etag') ?? undefined,
    };

    const metadata = validate(DownloadMetadataSchema, rawMeta, 'download metadata');

    return { stream: response.body as ReadableStream<Uint8Array>, metadata };
  }

  async list(options: ListOptions): Promise<ListResponse> {
    const validated = validate(ListOptionsNormalizedSchema, options, 'list options');

    const params = this.buildQuery({
      namespace: validated.namespace,
      tenant_id: validated.tenantId,
      limit: validated.limit,
      offset: validated.offset,
    });

    const jsonOpts: { signal?: AbortSignal } = {};
    if (validated.signal) jsonOpts.signal = validated.signal;

    const responseJson = await this.requestJson<ListResponse>(
      'GET',
      `/v1/objects?${params}`,
      jsonOpts,
    );

    return validate(ListResponseValidatedSchema, responseJson, 'list response');
  }

  async search(
    options: import('./types.js').SearchRequest,
  ): Promise<import('./types.js').SearchResponse> {
    const validated = validate(SearchRequestSchema, options, 'search request');

    // Encode validated request into API payload (snake_case) using a Zod codec
    const payload = z.encode(SearchRequestCodec, validated);

    const responseJson = await this.requestJson<Record<string, unknown>>(
      'POST',
      '/v1/objects/search',
      { body: payload },
    );
    return validate(SearchResponseValidatedSchema, responseJson, 'search response');
  }

  async textSearch(
    options: import('./types.js').SearchRequest,
  ): Promise<import('./types.js').SearchResponse> {
    const validated = validate(SearchRequestSchema, options, 'text search request');

    // Encode validated request into API payload (snake_case) using a Zod codec
    const payload = z.encode(SearchRequestCodec, validated);

    const responseJson = await this.requestJson<Record<string, unknown>>(
      'POST',
      '/v1/objects/search/text',
      { body: payload },
    );
    return validate(SearchResponseValidatedSchema, responseJson, 'text search response');
  }

  async *listAll(options: ListOptions): AsyncIterableIterator<StoredObject> {
    const pageSize = options.limit ?? 100;
    let offset = options.offset ?? 0;
    let hasMore = true;

    while (hasMore) {
      const response = await this.list({ ...options, limit: pageSize, offset });

      for (const obj of response.objects) yield obj;

      offset += response.objects.length;
      hasMore = response.objects.length === pageSize && offset < response.total;
    }
  }

  async delete(options: DeleteOptions): Promise<void> {
    const validated = validate(DeleteOptionsSchema, options, 'delete options');

    const params = this.buildQuery({ tenant_id: validated.tenantId });

    const deleteOpts: { signal?: AbortSignal } = {};
    if (validated.signal) deleteOpts.signal = validated.signal;

    await this.requestStream('DELETE', `/v1/objects/${validated.objectId}?${params}`, deleteOpts);
  }

  async batchDelete(
    objectIds: string[],
    tenantId: string,
    options?: { concurrency?: number; signal?: AbortSignal },
  ): Promise<import('./types.js').BatchDeleteResult> {
    const concurrency = options?.concurrency ?? 10;
    const succeeded: string[] = [];
    const failed: Array<{ objectId: string; error: string }> = [];

    const chunks: string[][] = [];
    for (let i = 0; i < objectIds.length; i += concurrency) {
      chunks.push(objectIds.slice(i, i + concurrency));
    }

    for (const chunk of chunks) {
      if (options?.signal?.aborted) {
        const remaining = objectIds.slice(succeeded.length + failed.length);
        remaining.forEach((id) => failed.push({ objectId: id, error: 'Aborted' }));
        break;
      }

      const results = await Promise.allSettled(
        chunk.map((objectId) => {
          const deleteOpts: DeleteOptions = { objectId, tenantId };
          if (options?.signal) deleteOpts.signal = options.signal;
          return this.delete(deleteOpts);
        }),
      );

      for (let idx = 0; idx < results.length; idx++) {
        const result = results[idx];
        const objectId = chunk[idx];

        if (objectId === undefined) {
          failed.push({ objectId: `<unknown-${idx}>`, error: 'Missing object id' });
          continue;
        }

        if (result === undefined) {
          failed.push({ objectId, error: 'Missing result' });
          continue;
        }

        if (result.status === 'fulfilled') {
          succeeded.push(objectId);
          continue;
        }

        if (result.status === 'rejected') {
          const err: unknown = result.reason;

          let msg: string;
          if (err instanceof Error) {
            msg = err.message;
          } else if (err === null || err === undefined) {
            msg = 'Unknown error';
          } else if (typeof err === 'object') {
            try {
              msg = JSON.stringify(err);
            } catch {
              msg = 'Unknown error';
            }
          } else if (typeof err === 'string') {
            msg = err;
          } else if (
            typeof err === 'number' ||
            typeof err === 'boolean' ||
            typeof err === 'bigint' ||
            typeof err === 'symbol'
          ) {
            msg = String(err);
          } else {
            msg = 'Unknown error';
          }

          failed.push({ objectId, error: msg });
          continue;
        }

        // Should not happen, but handle defensively
        failed.push({ objectId, error: 'Unknown settlement state' });
      }
    }

    return { succeeded, failed, total: objectIds.length };
  }
}
