import { describe, expect, it } from 'vitest';
import {
  createErrorFromResponse,
  ErrorCode,
  isRetryableStatus,
  JustStorageError,
  NetworkError,
  NotFoundError,
  parseRetryAfter,
  TimeoutError,
  TooManyRequestsError,
} from '../src/errors.js';

describe('Errors', () => {
  describe('JustStorageError', () => {
    it('should create error with all properties', () => {
      const error = new JustStorageError({
        message: 'Test error',
        code: ErrorCode.NetworkError,
        status: 500,
        requestId: 'req-123',
        retryable: true,
        endpoint: 'http://example.com',
        method: 'GET',
        context: { foo: 'bar' },
      });

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(ErrorCode.NetworkError);
      expect(error.status).toBe(500);
      expect(error.requestId).toBe('req-123');
      expect(error.retryable).toBe(true);
      expect(error.endpoint).toBe('http://example.com');
      expect(error.method).toBe('GET');
      expect(error.context).toEqual({ foo: 'bar' });
    });

    it('should support error chaining', () => {
      const cause = new Error('Original error');
      const error = new JustStorageError({
        message: 'Wrapped error',
        code: ErrorCode.Unknown,
        cause,
      });

      expect(error.cause).toBe(cause);
    });

    it('should serialize to JSON', () => {
      const error = new JustStorageError({
        message: 'Test',
        code: ErrorCode.NotFound,
        status: 404,
        requestId: 'req-123',
      });

      const json = error.toJSON();
      expect(json.message).toBe('Test');
      expect(json.code).toBe(ErrorCode.NotFound);
      expect(json.status).toBe(404);
      expect(json.requestId).toBe('req-123');
    });
  });

  describe('Specific error types', () => {
    it('should create NetworkError as retryable', () => {
      const error = new NetworkError('Connection failed');
      expect(error.retryable).toBe(true);
      expect(error.code).toBe(ErrorCode.NetworkError);
    });

    it('should create TimeoutError with timeout value', () => {
      const error = new TimeoutError('Timed out', 5000);
      expect(error.retryable).toBe(true);
      expect(error.code).toBe(ErrorCode.TimeoutError);
      expect(error.context?.timeout).toBe(5000);
    });

    it('should create NotFoundError as not retryable', () => {
      const error = new NotFoundError('Not found', 'req-123');
      expect(error.retryable).toBe(false);
      expect(error.code).toBe(ErrorCode.NotFound);
      expect(error.status).toBe(404);
      expect(error.requestId).toBe('req-123');
    });

    it('should create TooManyRequestsError with retry after', () => {
      const error = new TooManyRequestsError('Rate limited', 5000, 'req-123');
      expect(error.retryable).toBe(true);
      expect(error.code).toBe(ErrorCode.TooManyRequests);
      expect(error.status).toBe(429);
      expect(error.retryAfter).toBe(5000);
    });
  });

  describe('parseRetryAfter', () => {
    it('should parse seconds', () => {
      expect(parseRetryAfter('30')).toBe(30000); // 30 seconds in ms
      expect(parseRetryAfter('120')).toBe(120000);
    });

    it('should parse HTTP date', () => {
      const futureDate = new Date(Date.now() + 60000).toUTCString();
      const result = parseRetryAfter(futureDate);
      expect(result).toBeGreaterThan(50000);
      expect(result).toBeLessThan(70000);
    });

    it('should return undefined for invalid values', () => {
      expect(parseRetryAfter(null)).toBeUndefined();
      expect(parseRetryAfter('invalid')).toBeUndefined();
    });
  });

  describe('isRetryableStatus', () => {
    it('should identify retryable status codes', () => {
      expect(isRetryableStatus(429)).toBe(true);
      expect(isRetryableStatus(500)).toBe(true);
      expect(isRetryableStatus(502)).toBe(true);
      expect(isRetryableStatus(503)).toBe(true);
      expect(isRetryableStatus(504)).toBe(true);
    });

    it('should identify non-retryable status codes', () => {
      expect(isRetryableStatus(200)).toBe(false);
      expect(isRetryableStatus(400)).toBe(false);
      expect(isRetryableStatus(401)).toBe(false);
      expect(isRetryableStatus(404)).toBe(false);
    });
  });

  describe('createErrorFromResponse', () => {
    it('should create NotFoundError for 404', async () => {
      const response = new Response(JSON.stringify({ error: 'Object not found' }), {
        status: 404,
        headers: {
          'content-type': 'application/json',
          'x-request-id': 'req-123',
        },
      });

      const error = await createErrorFromResponse(response, 'GET', '/v1/objects/123');
      expect(error).toBeInstanceOf(NotFoundError);
      expect(error.message).toBe('Object not found');
      expect(error.requestId).toBe('req-123');
    });

    it('should create TooManyRequestsError for 429 with Retry-After', async () => {
      const response = new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: {
          'content-type': 'application/json',
          'retry-after': '60',
        },
      });

      const error = await createErrorFromResponse(response, 'POST', '/v1/objects');
      expect(error).toBeInstanceOf(TooManyRequestsError);
      expect((error as TooManyRequestsError).retryAfter).toBe(60000);
    });

    it('should handle plain text responses', async () => {
      const response = new Response('Internal Server Error', {
        status: 500,
        headers: { 'content-type': 'text/plain' },
      });

      const error = await createErrorFromResponse(response, 'GET', '/v1/objects');
      expect(error.message).toBe('Internal Server Error');
    });

    it('should fall back to status text when no body', async () => {
      const response = new Response(null, {
        status: 503,
        statusText: 'Service Unavailable',
      });

      const error = await createErrorFromResponse(response, 'GET', '/health');
      expect(error.message).toContain('Service Unavailable');
    });
  });
});
