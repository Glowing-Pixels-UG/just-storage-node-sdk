import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { AuthType, StorageClass, StorageClient } from '../src/index.js';

/**
 * Streaming upload and download example.
 */
async function main(): Promise<void> {
  const client = new StorageClient({
    endpoint: 'http://localhost:8080',
    token: process.env.JUST_STORAGE_TOKEN ?? 'your-jwt-token',
    authType: AuthType.Bearer,
  });

  const tenantId = 'tenant-123';
  const namespace = 'videos';

  try {
    console.log('=== Streaming Upload (Large File) ===');

    // Stream upload without loading entire file into memory
    const uploadStream = createReadStream('./large-video.mp4');

    const uploadedObject = await client.objects.upload(uploadStream, {
      namespace,
      tenantId,
      key: 'large-video.mp4',
      storageClass: StorageClass.Hot,
      contentType: 'video/mp4',
    });

    console.log('Uploaded:', uploadedObject.id);
    console.log('Size:', uploadedObject.size_bytes, 'bytes');

    console.log('\n=== Streaming Download ===');

    // Stream download
    const { stream, metadata } = await client.objects.download({
      objectId: uploadedObject.id,
      tenantId,
    });

    console.log('Downloading:', metadata.sizeBytes, 'bytes');

    // Process stream on-the-fly (e.g., pipe to another service)
    const outputStream = createWriteStream('./downloaded-video.mp4');
    await pipeline(stream, outputStream);

    console.log('Download complete');

    console.log('\n=== Range Request (Partial Download) ===');

    // Download only first 1MB
    const { stream: rangeStream } = await client.objects.download({
      objectId: uploadedObject.id,
      tenantId,
      range: 'bytes=0-1048575', // First 1MB
    });

    const partialStream = createWriteStream('./video-preview.mp4');
    await pipeline(rangeStream, partialStream);

    console.log('Partial download complete (first 1MB)');

    console.log('\n=== Upload from Buffer ===');

    // Upload small data from memory
    const buffer = new TextEncoder().encode('Hello, JustStorage!');

    const bufferObject = await client.objects.upload(buffer, {
      namespace,
      tenantId,
      key: 'hello.txt',
      storageClass: StorageClass.Hot,
      contentType: 'text/plain',
    });

    console.log('Buffer uploaded:', bufferObject.id);

    console.log('\n=== Download to Buffer ===');

    // Download small file to memory
    const { stream: bufferStream } = await client.objects.download({
      objectId: bufferObject.id,
      tenantId,
    });

    const chunks: Uint8Array[] = [];
    const reader = bufferStream.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }

    const downloadedBuffer = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
      downloadedBuffer.set(chunk, offset);
      offset += chunk.length;
    }

    const text = new TextDecoder().decode(downloadedBuffer);
    console.log('Downloaded text:', text);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

main().catch(console.error);
