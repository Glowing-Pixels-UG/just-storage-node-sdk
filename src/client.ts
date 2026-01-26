import { Readable } from 'stream';
import { ConfigurationError } from './errors.js';
import { RetryHandler, isIdempotentMethod } from './retry.js';
import type { RequestOptions as TransportRequestOptions } from './transport.js';
import { Transport } from './transport.js';

// Core types (no Zod dependency)
import type { ClientConfig, HealthResponse, ReadinessResponse } from './types.js';
import { AuthType } from './types.js';

import { ApiKeysAPI } from './api_keys.js';
import { ObjectsAPI } from './objects.js';
import { HealthResponseSchema, ReadinessResponseSchema } from './schemas/index.js';
import { validate } from './validation/index.js';

/**
 * Main client for JustStorage API.
 */

export class StorageClient {
  private readonly transport: Transport;
  private readonly retryHandler: RetryHandler;
  private readonly authType: AuthType;
  private readonly authHeader: string | undefined;

  /**
   * Objects operations namespace.
   */
  public readonly objects: ObjectsAPI;
  /** API key management namespace */
  public readonly apiKeys: ApiKeysAPI;

  constructor(config: ClientConfig) {
    // Validate configuration
    this.validateConfig(config);

    // Initialize transport
    this.transport = new Transport(config.endpoint, {
      ...config.transport,
      headers: {
        'User-Agent': config.userAgent ?? 'just-storage-node-sdk/1.0.0',
        ...config.transport?.headers,
      },
    });

    // Initialize retry handler
    this.retryHandler = new RetryHandler(config.retry);

    // Setup authentication
    this.authType = config.authType ?? AuthType.Bearer;
    if (config.token) {
      this.authHeader =
        this.authType === AuthType.ApiKey ? `ApiKey ${config.token}` : `Bearer ${config.token}`;
    }

    // Initialize API namespaces
    this.objects = new ObjectsAPI(this);
    this.apiKeys = new ApiKeysAPI(this);
  }

  /**
   * Check service health (no database check).
   *
   * @returns Health status
   */
  async health(): Promise<HealthResponse> {
    const response = await this.executeRequest('GET', '/health', { skipRetry: false });
    const json: unknown = await response.json();
    return validate(HealthResponseSchema, json, 'health response');
  }

  /**
   * Check service readiness (includes database check).
   *
   * @returns Readiness status
   */
  async readiness(): Promise<ReadinessResponse> {
    const response = await this.executeRequest('GET', '/health/ready', { skipRetry: false });
    const json: unknown = await response.json();
    return validate(ReadinessResponseSchema, json, 'readiness response');
  }

  /**
   * Validate client configuration.
   */
  private validateConfig(config: ClientConfig): void {
    if (!config.endpoint) {
      throw new ConfigurationError('Endpoint is required');
    }

    try {
      new URL(config.endpoint);
    } catch {
      throw new ConfigurationError('Invalid endpoint URL');
    }

    if (config.authType !== AuthType.None && !config.token) {
      throw new ConfigurationError('Token is required when authType is not None');
    }
  }

  /**
   * Execute a request with retry logic.
   * @internal
   */
  async executeRequest(
    method: string,
    path: string,
    options: {
      headers?: Record<string, string>;
      body?: ReadableStream<Uint8Array> | Uint8Array;
      signal?: AbortSignal;
      skipRetry?: boolean;
    } = {},
  ): Promise<Response> {
    const headers: Record<string, string> = {
      ...options.headers,
    };

    // Add authentication
    if (this.authHeader) {
      headers['Authorization'] = this.authHeader;
    }

    const executeOnce = async (): Promise<Response> => {
      const requestOptions: TransportRequestOptions = {
        method,
        path,
      };

      // Only set headers/body/signal when present to avoid undefined in strict types
      if (Object.keys(headers).length > 0) requestOptions.headers = headers;
      if (options.body !== undefined) requestOptions.body = options.body;
      if (options.signal !== undefined) requestOptions.signal = options.signal;

      const response = await this.transport.request(requestOptions);

      // Convert Node stream body to WHATWG ReadableStream for fetch Response
      let bodyInit: ReadableStream<Uint8Array> | Uint8Array | null = null;
      if (response.bodyWeb != null) {
        bodyInit = response.bodyWeb as ReadableStream<Uint8Array>;
      } else if (response.body) {
        bodyInit = Readable.toWeb(response.body) as ReadableStream<Uint8Array>;
      }

      return new Response(bodyInit, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    };

    // Only retry if it's safe (idempotent methods or explicit skip)
    if (options.skipRetry || !isIdempotentMethod(method)) {
      return executeOnce();
    }

    return this.retryHandler.execute(executeOnce, options.signal);
  }

  /**
   * Close the client and cleanup resources.
   */
  async close(): Promise<void> {
    await this.transport.close();
  }

  /**
   * Destroy the client immediately.
   */
  async destroy(): Promise<void> {
    await this.transport.destroy();
  }
}
