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

  it('create api key sends snake_case payload', async () => {
    const fakeResponse = {
      json: async () => ({
        id: 'k_2',
        tenant_id: 'tenant-1',
        name: 'k',
        permissions: { read: true, write: true, delete: false, admin: false },
        is_active: true,
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const iso = new Date().toISOString();
    await client.apiKeys.create({ name: 'k', expiresAt: new Date(iso) });

    expect(spy).toHaveBeenCalled();
    const call = spy.mock.calls.find(([method, path, opts]) => {
      if (!(method === 'POST' && path === '/v1/api-keys' && opts && opts.body !== undefined))
        return false;
      try {
        const decoded = JSON.parse(new TextDecoder().decode(opts.body));
        return Object.prototype.hasOwnProperty.call(decoded, 'expires_at');
      } catch {
        return false;
      }
    });

    expect(call).toBeDefined();
    const opts = call![2];
    const decoded = JSON.parse(new TextDecoder().decode(opts.body));
    expect(decoded.expires_at).toBe(iso);
  });

  it('update api key sends snake_case payload', async () => {
    const fakeResponse = {
      json: async () => ({
        id: 'k_1',
        tenant_id: 'tenant-1',
        name: 'k-updated',
        permissions: { read: true, write: true, delete: false, admin: false },
        is_active: true,
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const iso = new Date().toISOString();
    await client.apiKeys.update('k_1', { isActive: false, expiresAt: iso });

    expect(spy).toHaveBeenCalled();
    const call = spy.mock.calls.find(
      ([method, path, opts]) =>
        method === 'PUT' && path === '/v1/api-keys/k_1' && opts && opts.body !== undefined,
    );
    expect(call).toBeDefined();
    const opts = call![2];
    const decoded = JSON.parse(new TextDecoder().decode(opts.body));
    expect(decoded.is_active).toBe(false);
    expect(decoded.expires_at).toBe(iso);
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
