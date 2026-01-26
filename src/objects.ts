import { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { Sha256HashStream, sha256Hex } from './checksum.js';
import { ChecksumMismatchError } from './errors.js';
import {
  DeleteOptionsSchema,
  DownloadByKeyOptionsSchema,
  DownloadMetadataSchema,
  DownloadOptionsSchema,
  ListOptionsNormalizedSchema,
  ListResponseValidatedSchema,
  MetadataCodec,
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

export class ObjectsAPI extends BaseService {
  constructor(client: any) {
    super(client);
  }

  private buildQuery(params: Record<string, string | number | undefined>): string {
    const qp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) qp.set(k, String(v));
    }
    return qp.toString();
  }

  private async prepareUpload(
    data: ReadableStream<Uint8Array> | Readable | Uint8Array,
    options: UploadOptions & { calculateChecksum?: boolean },
  ) {
    const validated = validate(UploadOptionsNormalizedSchema, options, 'upload options');

    const headers: Record<string, string> = {};
    let clientChecksum: string | undefined;
    let hashStreamRef: Sha256HashStream | undefined;
    let body: ReadableStream<Uint8Array>;

    if (data instanceof Uint8Array) {
      if ((options as any).calculateChecksum) {
        clientChecksum = sha256Hex(data);
        headers['X-Client-Content-Hash'] = clientChecksum as string;
      }

      body = new ReadableStream({
        start(controller) {
          controller.enqueue(data);
          controller.close();
        },
      });
    } else if (data instanceof Readable) {
      if ((options as any).calculateChecksum) {
        const hashStream = new Sha256HashStream();
        hashStreamRef = hashStream;
        const passthrough = data.pipe(hashStream);
        body = Readable.toWeb(passthrough) as ReadableStream<Uint8Array>;
      } else {
        body = Readable.toWeb(data) as ReadableStream<Uint8Array>;
      }
    } else {
      if ((options as any).calculateChecksum) {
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
    const prepared = await this.prepareUpload(data, options);
    const { validated, headers, body, hashStreamRef } = prepared;
    let clientChecksum = prepared.clientChecksum;

    const params = this.buildQuery({
      namespace: validated.namespace,
      tenant_id: validated.tenantId,
    });
    if (validated.key) params && new URLSearchParams(params).set('key', validated.key);
    if (validated.storageClass)
      params && new URLSearchParams(params).set('storage_class', String(validated.storageClass));

    const requestOpts: Parameters<import('./client.js').StorageClient['executeRequest']>[2] = {
      headers,
      body,
      skipRetry: true,
    };
    if (validated.signal) requestOpts.signal = validated.signal;

    const response = await this.client.executeRequest('POST', `/v1/objects?${params}`, requestOpts);

    const json = await response.json();

    if (hashStreamRef) {
      await finished(hashStreamRef as any);
      // compute final digest
      const finalChecksum = hashStreamRef.digestHex();
      (clientChecksum as any) ??= finalChecksum;
    }

    const validatedResponse = validate(StoredObjectSchema, json, 'upload response');

    if ((options as any).calculateChecksum && clientChecksum) {
      const serverHash = (validatedResponse as any).content_hash ?? undefined;
      if (serverHash && serverHash !== clientChecksum) {
        throw new ChecksumMismatchError(clientChecksum as string, serverHash as string);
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

    const requestOptions: any = { headers };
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

    const requestOptions: any = { headers };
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

    const jsonOpts: any = {};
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

    const body: Record<string, unknown> = {
      namespace: validated.namespace,
      tenant_id: validated.tenantId,
      query: validated.query,
      key_contains: validated.keyContains,
      content_type: validated.contentType,
      storage_class: validated.storageClass,
      limit: validated.limit,
      offset: validated.offset,
    };

    if (validated.sizeRange) (body as Record<string, unknown>)['size_range'] = validated.sizeRange;

    const responseJson = await this.requestJson('POST', '/v1/objects/search', { body });
    return validate(SearchResponseValidatedSchema, responseJson, 'search response');
  }

  async textSearch(
    options: import('./types.js').SearchRequest,
  ): Promise<import('./types.js').SearchResponse> {
    const validated = validate(SearchRequestSchema, options, 'text search request');

    const body = {
      namespace: validated.namespace,
      tenant_id: validated.tenantId,
      query: validated.query,
      limit: validated.limit,
      offset: validated.offset,
    } as Record<string, any>;

    if (validated.keyContains) (body as any)['key_contains'] = validated.keyContains;
    if (validated.contentType) (body as any)['content_type'] = validated.contentType;

    const responseJson = await this.requestJson('POST', '/v1/objects/search/text', { body });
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

    const deleteOpts: any = {};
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

      results.forEach((result, idx) => {
        const objectId = chunk[idx] as string;
        if (result.status === 'fulfilled') succeeded.push(objectId);
        else failed.push({ objectId, error: result.reason?.message ?? 'Unknown error' });
      });
    }

    return { succeeded, failed, total: objectIds.length };
  }
}
