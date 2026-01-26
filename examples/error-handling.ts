import {
  AuthType,
  JustStorageError,
  NetworkError,
  NotFoundError,
  StorageClient,
  TooManyRequestsError,
  UnauthorizedError,
} from '../src/index.js';

/**
 * Error handling example demonstrating different error types and retry scenarios.
 */
async function main(): Promise<void> {
  const client = new StorageClient({
    endpoint: 'http://localhost:8080',
    token: process.env.JUST_STORAGE_TOKEN ?? 'your-jwt-token',
    authType: AuthType.Bearer,
    retry: {
      maxRetries: 3,
      initialDelay: 100,
      maxDelay: 5000,
    },
  });

  const tenantId = 'tenant-123';
  const namespace = 'models';

  console.log('=== Error Handling Examples ===\n');

  // Example 1: Handle not found error
  try {
    console.log('1. Attempting to download non-existent object...');
    await client.objects.download({
      objectId: 'non-existent-id',
      tenantId,
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      console.error('✓ Object not found (expected)');
      console.error('  Request ID:', error.requestId);
      console.error('  Status:', error.status);
    } else {
      console.error('✗ Unexpected error:', error);
    }
  }

  console.log();

  // Example 2: Handle authentication error
  try {
    console.log('2. Attempting with invalid token...');
    const invalidClient = new StorageClient({
      endpoint: 'http://localhost:8080',
      token: 'invalid-token',
      authType: AuthType.Bearer,
    });

    await invalidClient.objects.list({ namespace, tenantId });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      console.error('✓ Authentication failed (expected)');
      console.error('  Code:', error.code);
      console.error('  Retryable:', error.retryable);
    } else {
      console.error('✗ Unexpected error:', error);
    }
  }

  console.log();

  // Example 3: Handle rate limiting (with automatic retry)
  try {
    console.log('3. Simulating rate limit (will auto-retry)...');

    // The SDK will automatically retry with exponential backoff
    const response = await client.objects.list({ namespace, tenantId });
    console.log('✓ Request succeeded after retries');
    console.log('  Total objects:', response.total);
  } catch (error) {
    if (error instanceof TooManyRequestsError) {
      console.error('✗ Rate limit exceeded even after retries');
      console.error('  Retry after:', error.retryAfter, 'ms');
    } else if (error instanceof JustStorageError) {
      console.error('✗ Other error:', error.message);
    } else {
      console.error('✗ Unknown error:', error);
    }
  }

  console.log();

  // Example 4: Handle network errors
  try {
    console.log('4. Attempting with unreachable endpoint...');
    const unreachableClient = new StorageClient({
      endpoint: 'http://localhost:9999', // Wrong port
      token: 'test-token',
      authType: AuthType.Bearer,
      transport: {
        timeout: 2000, // Short timeout
      },
      retry: {
        maxRetries: 1, // Minimal retries for demo
      },
    });

    await unreachableClient.objects.list({ namespace, tenantId });
  } catch (error) {
    if (error instanceof NetworkError) {
      console.error('✓ Network error detected (expected)');
      console.error('  Retryable:', error.retryable);
    } else {
      console.error('✗ Unexpected error:', error);
    }
  }

  console.log();

  // Example 5: Handle abort signal
  try {
    console.log('5. Demonstrating request cancellation...');
    const controller = new AbortController();

    // Cancel after 100ms
    setTimeout(() => controller.abort(), 100);

    await client.objects.list({
      namespace,
      tenantId,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof JustStorageError && String(error.code) === 'ABORT_ERROR') {
      console.error('✓ Request cancelled successfully (expected)');
    } else {
      console.error('✗ Unexpected error:', error);
    }
  }

  console.log();

  // Example 6: Structured error logging
  try {
    console.log('6. Demonstrating structured error logging...');
    await client.objects.download({
      objectId: 'error-demo-id',
      tenantId,
    });
  } catch (error) {
    if (error instanceof JustStorageError) {
      console.error('✓ Error details:');
      console.error(JSON.stringify(error.toJSON(), null, 2));
    }
  }

  // Clean up
  await client.close();
}

main().catch(console.error);
