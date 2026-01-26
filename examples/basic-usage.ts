import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { AuthType, StorageClass, StorageClient } from '../src/index.js';

/**
 * Basic usage example demonstrating upload, download, list, and delete operations.
 */
async function main(): Promise<void> {
  // Create client with Bearer token
  const client = new StorageClient({
    endpoint: 'http://localhost:8080',
    token: process.env.JUST_STORAGE_TOKEN ?? 'your-jwt-token',
    authType: AuthType.Bearer,
  });

  const tenantId = 'tenant-123';
  const namespace = 'models';

  try {
    console.log('=== Upload Example ===');

    // Upload from file stream
    const fileStream = createReadStream('./example-file.txt');
    const uploadedObject = await client.objects.upload(fileStream, {
      namespace,
      tenantId,
      key: 'example-file.txt',
      storageClass: StorageClass.Hot,
      contentType: 'text/plain',
      metadata: {
        uploadedBy: 'example-script',
        version: '1.0',
      },
    });

    console.log('Uploaded object:', uploadedObject.id);
    console.log('Content hash:', uploadedObject.content_hash);

    console.log('\n=== Download Example ===');

    // Download by ID
    const { stream, metadata } = await client.objects.download({
      objectId: uploadedObject.id,
      tenantId,
    });

    console.log('Download metadata:', metadata);

    // Save to file
    const writeStream = createWriteStream('./downloaded-file.txt');
    await pipeline(stream, writeStream);
    console.log('File downloaded successfully');

    console.log('\n=== Download by Key Example ===');

    // Download by key
    const { stream: keyStream } = await client.objects.downloadByKey({
      namespace,
      tenantId,
      key: 'example-file.txt',
    });

    const keyWriteStream = createWriteStream('./downloaded-by-key.txt');
    await pipeline(keyStream, keyWriteStream);
    console.log('File downloaded by key successfully');

    console.log('\n=== List Example ===');

    // List objects with pagination
    const listResponse = await client.objects.list({
      namespace,
      tenantId,
      limit: 10,
      offset: 0,
    });

    console.log(`Found ${listResponse.total} objects`);
    console.log('First page:');
    for (const obj of listResponse.objects) {
      console.log(`  - ${obj.id} (${obj.key ?? 'no key'})`);
    }

    console.log('\n=== Async Iterator Example ===');

    // List all objects using async iterator
    console.log('All objects:');
    for await (const obj of client.objects.listAll({ namespace, tenantId, limit: 50 })) {
      console.log(`  - ${obj.id} (${obj.key ?? 'no key'})`);
    }

    console.log('\n=== Delete Example ===');

    // Delete object
    await client.objects.delete({
      objectId: uploadedObject.id,
      tenantId,
    });

    console.log('Object deleted successfully');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Clean up
    await client.close();
  }
}

main().catch(console.error);
