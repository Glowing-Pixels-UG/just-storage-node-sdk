import { Readable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { sha256Hex } from '../src/checksum.js';
import { StorageClient } from '../src/client.js';
import { ChecksumMismatchError } from '../src/errors.js';
import { AuthType } from '../src/types.js';

describe('Upload checksum verification', () => {
  it('verifies checksum for Uint8Array upload (match)', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const buf = new Uint8Array([1, 2, 3, 4]);
    const hash = sha256Hex(buf);

    const fakeResponse = {
      json: async () => ({
        id: 'obj',
        content_hash: hash,
        namespace: 'ns',
        tenant_id: 'tenant-1',
        status: 'COMMITTED',
        storage_class: 'hot',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.objects.upload(buf, {
      namespace: 'ns',
      tenantId: 'tenant-1',
      calculateChecksum: true,
    });
    expect(res.id).toBe('obj');
    expect(spy).toHaveBeenCalled();
  });

  it('throws ChecksumMismatchError for Uint8Array upload (mismatch)', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const buf = new Uint8Array([1, 2, 3, 4]);

    const fakeResponse = {
      json: async () => ({
        id: 'obj',
        content_hash: 'deadbeef',
        namespace: 'ns',
        tenant_id: 'tenant-1',
        status: 'COMMITTED',
        storage_class: 'hot',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    await expect(async () => {
      await client.objects.upload(buf, {
        namespace: 'ns',
        tenantId: 'tenant-1',
        calculateChecksum: true,
      });
    }).rejects.toThrow(ChecksumMismatchError);

    expect(spy).toHaveBeenCalled();
  });

  it('verifies checksum for Readable upload', async () => {
    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 't',
      authType: AuthType.Bearer,
    });
    const buf = Buffer.from([5, 6, 7, 8]);
    const stream = Readable.from([buf]);
    const hash = sha256Hex(buf);

    const fakeResponse = {
      json: async () => ({
        id: 'obj',
        content_hash: hash,
        namespace: 'ns',
        tenant_id: 'tenant-1',
        status: 'COMMITTED',
        storage_class: 'hot',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    } as any;
    const spy = vi.spyOn(client as any, 'executeRequest').mockResolvedValue(fakeResponse);

    const res = await client.objects.upload(stream, {
      namespace: 'ns',
      tenantId: 'tenant-1',
      calculateChecksum: true,
    });
    expect(res.id).toBe('obj');
    expect(spy).toHaveBeenCalled();
  });
});
