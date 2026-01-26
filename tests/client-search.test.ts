import { describe, expect, it, vi } from 'vitest';
import { StorageClient } from '../src/client.js';
import { AuthType } from '../src/types.js';

describe('ObjectsAPI.search', () => {
  it('sends POST /v1/objects/search with JSON body and validates response', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });

    const fakeResponse = {
      json: async () => ({ objects: [], total: 0, limit: 50, offset: 0 }),
    } as any;

    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.objects.search({
      namespace: 'ns',
      tenantId: 'tenant-1',
      query: 'foo',
      limit: 50,
      offset: 0,
    });

    expect(spy).toHaveBeenCalled();
    const [method, path, opts] = spy.mock.calls[0];
    expect(method).toBe('POST');
    expect(path).toBe('/v1/objects/search');

    // Confirm JSON body includes snake_case tenant_id
    const decoded = JSON.parse(new TextDecoder().decode(opts.body));
    expect(decoded.namespace).toBe('ns');
    expect(decoded.tenant_id).toBe('tenant-1');

    expect(res.objects).toHaveLength(0);
  });
});
