import { Readable } from 'stream';
import { Agent, request } from 'undici';
import { AbortError, createErrorFromResponse, NetworkError, TimeoutError } from './errors.js';
import type { TransportConfig } from './types.js';

/** Node-first transport body types */
export type TransportBody = ReadableStream<Uint8Array> | Buffer | Uint8Array | string | Readable;

/**
 * HTTP request options.
 */
export interface RequestOptions {
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: TransportBody;
  signal?: AbortSignal;
  timeout?: number;
}

/**
 * HTTP response.
 */
export interface TransportResponse {
  status: number;
  statusText: string;
  headers: Headers;
  /** Node Readable (truthful to undici.request) */
  body: Readable | null;
  /** Convenience Web Readable stream view (derived from `body`) */
  bodyWeb?: ReadableStream<Uint8Array> | null;
}

/**
 * Transport layer abstraction for HTTP requests.
 * Uses undici for performance with Node streams (undici.request returns Node Readables).
 */
export class Transport {
  private readonly baseURL: string;
  private readonly agent: Agent;
  private readonly defaultHeaders: Record<string, string>;
  private readonly timeout: number;

  constructor(baseURL: string, config: TransportConfig = {}) {
    this.baseURL = baseURL.replace(/\/$/, '');
    this.timeout = config.timeout ?? 30000;
    this.defaultHeaders = config.headers ?? {};

    // Create undici Agent for connection pooling; keep for multi-origin compatibility
    this.agent = new Agent({
      connect: {
        timeout: config.connectTimeout ?? 10000,
        keepAlive: config.keepAlive ?? true,
      },
      connections: config.maxConnections ?? 100,
    });
  }

  /**
   * Execute an HTTP request.
   */
  public async request(options: RequestOptions): Promise<TransportResponse> {
    const url = `${this.baseURL}${options.path}`;
    const headers = { ...this.defaultHeaders, ...options.headers };
    const timeout = options.timeout ?? this.timeout;

    // Create a timeout controller and ensure we can identify timeouts
    const timeoutController = new AbortController();
    // Attach a DOMException-based abort reason so we can distinguish timeouts
    const timeoutId = setTimeout(() => {
      // Use feature detection instead of @ts-ignore to avoid ts-ignore and ensure clarity
      if (typeof DOMException === 'function') {
        timeoutController.abort(new DOMException(`Timeout after ${timeout}ms`, 'TimeoutError'));
      } else {
        timeoutController.abort();
      }
    }, timeout);

    // Compose user signal + timeout signal, with cleanup
    const { signal, cleanup } = this.composeSignals(options.signal, timeoutController.signal);

    try {
      // Normalize request body to Node Readable / Buffer / string
      let body: string | Uint8Array | Buffer | Readable | undefined;
      if (options.body) {
        // Detect WHATWG ReadableStream by checking getReader at runtime using a lightweight type guard
        type MaybeWithGetReader = { getReader?: unknown };
        const isWebReadable = (v: unknown): v is ReadableStream<Uint8Array> =>
          typeof (v as MaybeWithGetReader).getReader === 'function';

        if (isWebReadable(options.body)) {
          // Convert WHATWG ReadableStream -> Node Readable via async generator to avoid lib-type mismatches
          const webStream = options.body as ReadableStream<Uint8Array>;
          const iterator = async function* (): AsyncGenerator<Uint8Array, void, undefined> {
            const reader = webStream.getReader();
            try {
              while (true) {
                const result = await reader.read();
                if (result.done) return;
                yield result.value;
              }
            } finally {
              try {
                reader.releaseLock?.();
              } catch {
                /* ignore */
              }
            }
          };
          body = Readable.from(iterator());
        } else {
          body = options.body as string | Uint8Array | Buffer | Readable;
        }
      }

      const response = await request(url, {
        method: options.method as unknown as any,
        headers,
        body: body ?? null,
        signal,
        dispatcher: this.agent,
      });

      // Build Headers preserving multi-value entries
      const resHeaders = new Headers();
      for (const [k, v] of Object.entries(response.headers || {})) {
        if (Array.isArray(v)) v.forEach((val) => resHeaders.append(k, String(val)));
        else resHeaders.append(k, String(v));
      }

      if (!response.statusCode || response.statusCode >= 400) {
        // Convert Node Readable to Web ReadableStream for error handling so createErrorFromResponse
        // can operate on a proper fetch-like Response
        const webBody = response.body
          ? (Readable.toWeb(response.body) as ReadableStream<Uint8Array>)
          : null;
        const fetchResponse = new Response(webBody, {
          status: response.statusCode,
          statusText: String(response.statusCode),
          headers: resHeaders,
        });

        // Important: do not leak sockets — let createErrorFromResponse decide whether to consume body
        throw await createErrorFromResponse(fetchResponse, options.method, url);
      }

      const nodeBody = (response.body as Readable) ?? null;

      return {
        status: response.statusCode,
        statusText: String(response.statusCode),
        headers: resHeaders,
        body: nodeBody,
        bodyWeb: nodeBody ? (Readable.toWeb(nodeBody) as ReadableStream<Uint8Array>) : null,
      };
    } catch (error) {
      // Normalize errors
      if (error instanceof Error) {
        const maybe = error as unknown as { name?: string; code?: string; message?: string };
        // Timeout detection via DOMException name or TimeoutError name
        if (maybe.name === 'TimeoutError') {
          throw new TimeoutError(`Request timeout after ${timeout}ms`, timeout);
        }

        if (maybe.name === 'AbortError') {
          throw new AbortError('Request was aborted');
        }

        // Network errors by code if available
        const code = maybe.code;
        if (
          code === 'ECONNREFUSED' ||
          code === 'ENOTFOUND' ||
          code === 'ECONNRESET' ||
          code === 'UND_ERR_SOCKET'
        ) {
          throw new NetworkError(`Network error: ${maybe.message ?? String(error)}`, error);
        }
      }

      throw error;
    } finally {
      // Cleanup listeners and timeout
      cleanup?.();
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  /**
   * Compose two AbortSignals into one signal and return a cleanup handler to remove listeners.
   * Uses AbortSignal.any when available; falls back to manual combination with listener cleanup.
   */
  private composeSignals(
    userSignal: AbortSignal | undefined,
    timeoutSignal: AbortSignal,
  ): { signal: AbortSignal; cleanup?: () => void } {
    // Prefer AbortSignal.any when available (safely introspect without `any`)
    const maybeAny = (AbortSignal as unknown as { any?: unknown }).any;
    if (typeof maybeAny === 'function') {
      try {
        return {
          signal: AbortSignal.any([timeoutSignal, ...(userSignal ? [userSignal] : [])]),
        };
      } catch {
        // fall through to manual implementation
      }
    }

    if (!userSignal) return { signal: timeoutSignal };

    const controller = new AbortController();
    const onAbort = (): void => controller.abort();

    userSignal.addEventListener('abort', onAbort, { once: true });
    timeoutSignal.addEventListener('abort', onAbort, { once: true });

    const cleanup = (): void => {
      try {
        userSignal.removeEventListener('abort', onAbort as (this: any, ev?: unknown) => void);
      } catch {
        // ignore errors while removing listeners
      }
      try {
        timeoutSignal.removeEventListener('abort', onAbort as (this: any, ev?: unknown) => void);
      } catch {
        // ignore errors while removing listeners
      }
    };

    return { signal: controller.signal, cleanup };
  }

  /**
   * Close the transport and cleanup resources.
   */
  public async close(): Promise<void> {
    await this.agent.close();
  }

  /**
   * Destroy the transport immediately.
   */
  public async destroy(): Promise<void> {
    await this.agent.destroy();
  }
}
