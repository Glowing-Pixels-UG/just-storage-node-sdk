import { describe, expect, it, vi } from 'vitest';
import { StorageClient } from '../src/client.js';
import { AuthType } from '../src/types.js';

describe('API Keys', () => {
  const client = new StorageClient({
    endpoint: 'http://localhost:8080',
    token: 't',
    authType: AuthType.Bearer,
  });

  it('create api key', async () => {
    const fakeResponse = {
      json: async () => ({
        id: 'k_1',
        tenant_id: 'tenant-1',
        name: 'k',
        permissions: { read: true, write: false, delete: false, admin: false },
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const key = await client.apiKeys.create({
      name: 'k',
      permissions: { read: true, write: false, delete: false, admin: false },
    });

    expect(spy).toHaveBeenCalled();
    expect(key.id).toBe('k_1');
  });

  it('list api keys', async () => {
    const fakeResponse = { json: async () => ({ api_keys: [], total: 0 }) } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.apiKeys.list({ limit: 10, offset: 0 });

    expect(spy).toHaveBeenCalled();
    expect(res.total).toBe(0);
  });

  it('get api key', async () => {
    const fakeResponse = {
      json: async () => ({
        id: 'k_1',
        tenant_id: 'tenant-1',
        name: 'k',
        permissions: { read: true, write: false, delete: false, admin: false },
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.apiKeys.get('k_1');

    expect(spy).toHaveBeenCalled();
    expect(res.id).toBe('k_1');
  });

  it('update api key', async () => {
    const fakeResponse = {
      json: async () => ({
        id: 'k_1',
        tenant_id: 'tenant-1',
        name: 'k-updated',
        permissions: { read: true, write: true, delete: false, admin: false },
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.apiKeys.update('k_1', {
      name: 'k-updated',
      permissions: { read: true, write: true, delete: false, admin: false },
    });

    expect(spy).toHaveBeenCalled();
    expect(res.name).toBe('k-updated');
  });

  it('delete api key', async () => {
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue({});

    await client.apiKeys.delete('k_1');

    expect(spy).toHaveBeenCalled();
  });
});
