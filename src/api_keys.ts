import { z } from 'zod';
import type { StorageClient } from './client.js';
import {
  ApiKeyDtoSchema,
  ApiKeyListResponseSchema,
  CreateApiKeyCodec,
  CreateApiKeyInputSchema,
  CreateApiKeyRequestSchema,
  UpdateApiKeyCodec,
  UpdateApiKeyInputSchema,
  UpdateApiKeyRequestSchema,
} from './schemas/index.js';
import { BaseService } from './service.js';
import type {
  ApiKeyDto,
  ApiKeyListResponse,
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
} from './types.js';
import { validate } from './validation/index.js';

export class ApiKeysAPI extends BaseService {
  constructor(client: StorageClient) {
    super(client);
  }

  async create(request: CreateApiKeyRequest): Promise<ApiKeyDto> {
    // Validate request (domain shape)
    const validated = validate(
      CreateApiKeyInputSchema,
      request,
      'create api key request',
    ) as z.output<typeof CreateApiKeyRequestSchema>;
    // Encode to wire payload using codec
    const payload = z.encode(CreateApiKeyCodec, validated);

    const responseJson = await this.requestJson<ApiKeyDto>('POST', '/v1/api-keys', {
      body: payload,
    });
    return validate(ApiKeyDtoSchema, responseJson, 'create api key response');
  }

  async list(options?: {
    limit?: number;
    offset?: number;
    signal?: AbortSignal;
  }): Promise<ApiKeyListResponse> {
    const params = new URLSearchParams();
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.offset !== undefined) params.set('offset', String(options.offset));

    const path = params.toString() ? `/v1/api-keys?${params.toString()}` : '/v1/api-keys';

    const reqOpts: { signal?: AbortSignal } = {};
    if (options?.signal) reqOpts.signal = options.signal;

    const responseJson = await this.requestJson<ApiKeyListResponse>('GET', path, reqOpts);
    return validate(ApiKeyListResponseSchema, responseJson, 'list api keys response');
  }

  async get(id: string): Promise<ApiKeyDto> {
    const responseJson = await this.requestJson<ApiKeyDto>('GET', `/v1/api-keys/${id}`);
    return validate(ApiKeyDtoSchema, responseJson, 'get api key response');
  }

  async update(id: string, request: UpdateApiKeyRequest): Promise<ApiKeyDto> {
    const validated = validate(
      UpdateApiKeyInputSchema,
      request,
      'update api key request',
    ) as z.output<typeof UpdateApiKeyRequestSchema>;
    const payload = z.encode(UpdateApiKeyCodec, validated);

    const responseJson = await this.requestJson<ApiKeyDto>('PUT', `/v1/api-keys/${id}`, {
      body: payload,
    });

    return validate(ApiKeyDtoSchema, responseJson, 'update api key response');
  }

  async delete(id: string): Promise<void> {
    await this.requestStream('DELETE', `/v1/api-keys/${id}`);
  }
}
