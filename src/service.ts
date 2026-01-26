import type { StorageClient } from './client.js';

export class BaseService {
  constructor(protected readonly client: StorageClient) {}

  protected async requestJson<T>(
    method: string,
    path: string,
    options?: { body?: any; headers?: Record<string, string>; signal?: AbortSignal },
  ): Promise<T> {
    const requestOpts: Parameters<typeof this.client.executeRequest>[2] = {
      headers: { ...(options?.headers ?? {}) },
    };

    if (options?.signal) requestOpts.signal = options.signal;

    if (options?.body !== undefined) {
      // If body is a raw Uint8Array or ReadableStream, pass through. Otherwise encode as JSON.
      if (
        options.body instanceof Uint8Array ||
        typeof (options.body as any)?.getReader === 'function'
      ) {
        requestOpts.body = options.body as any;
      } else {
        requestOpts.headers = { 'Content-Type': 'application/json', ...requestOpts.headers };
        requestOpts.body = new TextEncoder().encode(JSON.stringify(options.body));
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
