import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { formatZodError } from '../src/validation/validate.js';

describe('validate.formatZodError', () => {
  it('formats ZodError as string', () => {
    const schema = z.object({ name: z.string().min(1) });
    const result = schema.safeParse({ name: '' });
    expect(result.success).toBe(false);
    const formatted = formatZodError(result.error);
    expect(typeof formatted).toBe('string');
    expect(formatted.length).toBeGreaterThan(0);
    expect(formatted).toContain('name');
  });

  it('respects maxErrors option', () => {
    const schema = z.object({
      a: z.string().min(1),
      b: z.string().min(1),
      c: z.string().min(1),
    });
    const result = schema.safeParse({ a: '', b: '', c: '' });
    expect(result.success).toBe(false);
    const formatted = formatZodError(result.error, { maxErrors: 1 });
    const lines = formatted.split('\n');
    // header + 1 error + maybe blank line
    expect(lines.length).toBeLessThanOrEqual(3);
  });
});
