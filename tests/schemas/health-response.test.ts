import { describe, expect, it } from 'vitest';
import {
  HealthResponseSchema,
  HealthResponseValidatedSchema,
  ReadinessResponseSchema,
} from '../../src/schemas/health-response.js';

describe('HealthResponseSchema', () => {
  it('parses valid health response', () => {
    const valid = { status: 'healthy', service: 'just-storage', version: '1.0.0' };
    const parsed = HealthResponseSchema.parse(valid);
    expect(parsed.status).toBe('healthy');
  });

  it('accepts minimal response', () => {
    const minimal = { status: 'ok' };
    expect(() => HealthResponseSchema.parse(minimal)).not.toThrow();
  });
});

describe('ReadinessResponseSchema', () => {
  it('parses valid readiness response', () => {
    const valid = { status: 'ready', service: 'just-storage', database: 'connected' };
    const parsed = ReadinessResponseSchema.parse(valid);
    expect(parsed.database).toBe('connected');
  });

  it('accepts error field', () => {
    const withError = { status: 'not ready', error: 'DB connection failed' };
    expect(() => ReadinessResponseSchema.parse(withError)).not.toThrow();
  });
});

describe('HealthResponseValidatedSchema', () => {
  it('accepts healthy status', () => {
    expect(() => HealthResponseValidatedSchema.parse({ status: 'healthy' })).not.toThrow();
    expect(() => HealthResponseValidatedSchema.parse({ status: 'ok' })).not.toThrow();
    expect(() => HealthResponseValidatedSchema.parse({ status: 'UP' })).not.toThrow();
  });

  it('rejects unhealthy status', () => {
    expect(() => HealthResponseValidatedSchema.parse({ status: 'down' })).toThrow(/not healthy/);
    expect(() => HealthResponseValidatedSchema.parse({ status: 'error' })).toThrow(/not healthy/);
  });
});
