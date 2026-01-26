import { MockAgent } from 'undici';
import { describe, expect, it } from 'vitest';
import { StorageClient } from '../src/client.js';
import { AuthType } from '../src/types.js';

describe('Transport with Undici MockAgent', () => {
  it('upload uses mock agent and returns parsed object', async () => {
    const mockAgent = new MockAgent();
    const pool = mockAgent.get('http://localhost:8080');

    pool.intercept({ path: '/v1/objects?namespace=ns&tenant_id=t', method: 'POST' }).reply(
      201,
      JSON.stringify({
        id: 'obj-1',
        namespace: 'ns',
        tenant_id: 't',
        status: 'COMMITTED',
        storage_class: 'hot',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
      { headers: { 'content-type': 'application/json' } },
    );

    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      authType: AuthType.None,
    });

    // Use the MockPool for this origin and attach it to the transport
    (client as any).transport.agent = pool;

    const result = await client.objects.upload(new Uint8Array([1, 2, 3]), {
      namespace: 'ns',
      tenantId: 't',
    });

    expect(result.id).toBe('obj-1');

    await mockAgent.close();
  });

  it('download returns stream with headers from mock agent', async () => {
    const mockAgent = new MockAgent();
    const pool = mockAgent.get('http://localhost:8080');

    pool
      .intercept({ path: '/v1/objects/obj-1?tenant_id=t', method: 'GET' })
      .reply(200, 'hello', { headers: { 'x-content-hash': 'abc', 'content-length': '5' } });

    const client = new StorageClient({
      endpoint: 'http://localhost:8080',
      authType: AuthType.None,
    });
    (client as any).transport.agent = pool;

    const { stream: _stream, metadata } = await client.objects.download({
      objectId: 'obj-1',
      tenantId: 't',
    });
    expect(metadata.contentHash).toBe('abc');

    await mockAgent.close();
  });
});
