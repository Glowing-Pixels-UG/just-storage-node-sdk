import { Readable } from 'node:stream';
import { Agent, request } from 'undici';
import { AbortError, createErrorFromResponse, NetworkError, TimeoutError } from './errors.js';
import type { TransportConfig } from './types.js';

/**
 * HTTP request options.
 */
export interface RequestOptions {
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: ReadableStream<Uint8Array> | Buffer | Uint8Array | string | Readable;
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
  body: ReadableStream<Uint8Array> | null;
}

/**
 * Transport layer abstraction for HTTP requests.
 * Uses undici for performance with fetch-like API.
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

    // Create undici Agent for connection pooling
    this.agent = new Agent({
      connect: {
        timeout: config.connectTimeout ?? 10000,
        keepAlive: config.keepAlive ?? true,
        // Note: undici's Agent API may vary; we avoid passing unknown properties like keepAliveTimeout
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

    try {
      // Create timeout signal
      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => timeoutController.abort(), timeout);

      // Combine user signal with timeout signal
      const signal = options.signal
        ? this.combineSignals(options.signal, timeoutController.signal)
        : timeoutController.signal;

      try {
        // Convert Web ReadableStream to Node Readable for undici compatibility
        let body: string | Uint8Array | Buffer | Readable | undefined;
        if (options.body) {
          // Runtime check for Web ReadableStream (has getReader method)
          const hasGetReader =
            typeof (options.body as { getReader?: unknown }).getReader === 'function';
          if (hasGetReader) {
            // Convert Web ReadableStream to Node Readable
            body = Readable.fromWeb(options.body as Parameters<typeof Readable.fromWeb>[0]);
          } else {
            // Already Node-compatible (Buffer, Uint8Array, string, Readable)
            body = options.body as Readable | Buffer | Uint8Array | string;
          }
        }

        const response = await request(url, {
          method: options.method,
          headers,
          body: body ?? null,
          signal,
          dispatcher: this.agent,
        });

        clearTimeout(timeoutId);

        // Check for HTTP errors
        if (!response.statusCode || response.statusCode >= 400) {
          // Convert response to fetch Response for error handling
          const bodyStream = response.body as unknown as ReadableStream<Uint8Array> | null;
          const fetchResponse = new Response(bodyStream, {
            status: response.statusCode,
            statusText: response.statusCode.toString(),
            headers: new Headers(response.headers as Record<string, string>),
          });

          throw await createErrorFromResponse(fetchResponse, options.method, url);
        }

        return {
          status: response.statusCode,
          statusText: response.statusCode.toString(),
          headers: new Headers(response.headers as Record<string, string>),
          body: response.body as unknown as ReadableStream<Uint8Array>,
        };
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (error) {
      if (error instanceof Error) {
        // Handle abort
        if (error.name === 'AbortError') {
          throw new AbortError('Request was aborted');
        }

        // Handle timeout
        if (error.message?.includes('timeout') || error.name === 'TimeoutError') {
          throw new TimeoutError(`Request timeout after ${timeout}ms`, timeout);
        }

        // Network errors
        if (
          error.message?.includes('ECONNREFUSED') ||
          error.message?.includes('ENOTFOUND') ||
          error.message?.includes('ECONNRESET')
        ) {
          throw new NetworkError(`Network error: ${error.message}`, error);
        }
      }

      // Re-throw if already a JustStorageError
      throw error;
    }
  }

  /**
   * Combine multiple abort signals.
   */
  private combineSignals(signal1: AbortSignal, signal2: AbortSignal): AbortSignal {
    const controller = new AbortController();

    const abort = (): void => controller.abort();

    if (signal1.aborted || signal2.aborted) {
      controller.abort();
    } else {
      signal1.addEventListener('abort', abort, { once: true });
      signal2.addEventListener('abort', abort, { once: true });
    }

    return controller.signal;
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
