import {
  ApiKeyDtoSchema,
  ApiKeyListResponseSchema,
  CreateApiKeyRequestSchema,
  UpdateApiKeyRequestSchema,
} from './schemas/index.js';
import type {
  ApiKeyDto,
  ApiKeyListResponse,
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
} from './types.js';
import { validate } from './validation/index.js';

export class ApiKeysAPI {
  constructor(private readonly client: any) {}

  async create(request: CreateApiKeyRequest): Promise<ApiKeyDto> {
    const validated = validate(CreateApiKeyRequestSchema, request, 'create api key');

    const body: Record<string, unknown> = {
      name: validated.name,
    };

    if (validated.description) body.description = validated.description;
    if (validated.permissions) body.permissions = validated.permissions;
    if (validated.expiresAt)
      body.expires_at =
        typeof validated.expiresAt === 'string'
          ? validated.expiresAt
          : (validated.expiresAt as Date).toISOString();

    const response = await this.client.executeRequest('POST', '/v1/api-keys', {
      headers: { 'Content-Type': 'application/json' },
      body: new TextEncoder().encode(JSON.stringify(body)),
    });
    const json = await response.json();
    return validate(ApiKeyDtoSchema, json, 'create api key response');
  }

  async list(options?: {
    limit?: number;
    offset?: number;
    signal?: AbortSignal;
  }): Promise<ApiKeyListResponse> {
    const params = new URLSearchParams();
    if (options?.limit !== undefined) params.set('limit', String(options.limit));
    if (options?.offset !== undefined) params.set('offset', String(options.offset));

    const requestOpts: any = {};
    if (options?.signal) requestOpts.signal = options.signal;

    const path = params.toString() ? `/v1/api-keys?${params.toString()}` : '/v1/api-keys';

    const response = await this.client.executeRequest('GET', path, requestOpts);
    const json = await response.json();
    return validate(ApiKeyListResponseSchema, json, 'list api keys response');
  }

  async get(id: string): Promise<ApiKeyDto> {
    const response = await this.client.executeRequest('GET', `/v1/api-keys/${id}`, {});
    const json = await response.json();
    return validate(ApiKeyDtoSchema, json, 'get api key response');
  }

  async update(id: string, request: UpdateApiKeyRequest): Promise<ApiKeyDto> {
    const validated = validate(UpdateApiKeyRequestSchema, request, 'update api key');

    const body: Record<string, unknown> = {};
    if (validated.name) body.name = validated.name;
    if (validated.description) body.description = validated.description;
    if (validated.permissions) body.permissions = validated.permissions;
    if (validated.isActive !== undefined) body.is_active = validated.isActive;
    if (validated.expiresAt)
      body.expires_at =
        typeof validated.expiresAt === 'string'
          ? validated.expiresAt
          : (validated.expiresAt as Date).toISOString();

    const response = await this.client.executeRequest('PUT', `/v1/api-keys/${id}`, {
      headers: { 'Content-Type': 'application/json' },
      body: new TextEncoder().encode(JSON.stringify(body)),
    });

    const json = await response.json();
    return validate(ApiKeyDtoSchema, json, 'update api key response');
  }

  async delete(id: string): Promise<void> {
    await this.client.executeRequest('DELETE', `/v1/api-keys/${id}`, {});
  }
}
