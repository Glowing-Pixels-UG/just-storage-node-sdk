import { Readable } from 'node:stream';
import type { StorageClient } from './client.js';

type BodyInput = Uint8Array | Readable | ReadableStream<Uint8Array> | Record<string, unknown>;

function isWebReadable(v: unknown): v is ReadableStream<Uint8Array> {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as { getReader?: unknown }).getReader === 'function'
  );
}

function isNodeReadable(v: unknown): v is Readable {
  return v instanceof Readable;
}

export class BaseService {
  constructor(protected readonly client: StorageClient) {}

  protected async requestJson<T, B extends BodyInput = BodyInput>(
    method: string,
    path: string,
    options?: { body?: B; headers?: Record<string, string>; signal?: AbortSignal },
  ): Promise<T> {
    const requestOpts: Parameters<typeof this.client.executeRequest>[2] = {
      headers: { ...(options?.headers ?? {}) },
    };

    if (options?.signal) requestOpts.signal = options.signal;

    if (options?.body !== undefined) {
      const body = options.body as BodyInput;

      if (body instanceof Uint8Array) {
        requestOpts.body = body;
      } else if (isWebReadable(body)) {
        requestOpts.body = body;
      } else if (isNodeReadable(body)) {
        // convert Node Readable to Web ReadableStream
        requestOpts.body = Readable.toWeb(body) as ReadableStream<Uint8Array>;
      } else {
        requestOpts.headers = { 'Content-Type': 'application/json', ...requestOpts.headers };
        requestOpts.body = new TextEncoder().encode(JSON.stringify(body));
      }
    }

    const response = await this.client.executeRequest(method, path, requestOpts);
    const json = await response.json();
    return json as T;
  }

  protected async requestStream(
    method: string,
    path: string,
    options?: { headers?: Record<string, string>; signal?: AbortSignal },
  ): Promise<Response> {
    const requestOpts: Parameters<typeof this.client.executeRequest>[2] = {};
    if (options?.headers) requestOpts.headers = options.headers;
    if (options?.signal) requestOpts.signal = options.signal;

    const response = await this.client.executeRequest(method, path, requestOpts);
    return response;
  }
}
