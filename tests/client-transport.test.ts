import { describe, expect, it, vi } from 'vitest';
import { StorageClient } from '../src/client.js';
import { AuthType } from '../src/types.js';

describe('Client transport integration (unit)', () => {
  it('upload adds query params for namespace and tenant_id', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue({
      json: async () => ({
        id: 'obj',
        namespace: 'ns',
        tenant_id: 'tenant-1',
        status: 'COMMITTED',
        storage_class: 'hot',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });

    await client.objects.upload(new Uint8Array([1, 2, 3]), {
      namespace: 'NS',
      tenantId: 'tenant-1',
    });

    expect(spy).toHaveBeenCalled();
    const [method, path] = spy.mock.calls[0];
    expect(method).toBe('POST');
    expect(path).toMatch(/\/v1\/objects\?(.+&)?namespace=ns/);
    expect(path).toMatch(/tenant_id=tenant-1/);
  });

  it('download includes tenant_id query param', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const fakeResponse = {
      headers: new Map([
        ['x-content-hash', 'abc'],
        ['content-length', '123'],
      ]),
      body: new ReadableStream(),
      json: async () => ({}),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    await client.objects.download({ objectId: 'obj_1', tenantId: 'tenant-1' });

    expect(spy).toHaveBeenCalled();
    const [method, path] = spy.mock.calls[0];
    expect(method).toBe('GET');
    expect(path).toBe('/v1/objects/obj_1?tenant_id=tenant-1');
  });

  it('delete includes tenant_id query param', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue({});

    await client.objects.delete({ objectId: 'obj_1', tenantId: 'tenant-1' });

    expect(spy).toHaveBeenCalled();
    const [method, path] = spy.mock.calls[0];
    expect(method).toBe('DELETE');
    expect(path).toBe('/v1/objects/obj_1?tenant_id=tenant-1');
  });
});
