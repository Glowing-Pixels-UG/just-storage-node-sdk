import { createHash } from 'node:crypto';
import { Transform, TransformCallback } from 'node:stream';

/**
 * Transform stream that computes SHA-256 hash for passing data
 */
export class Sha256HashStream extends Transform {
  private hash = createHash('sha256');

  override _transform(
    chunk: Buffer | string,
    _encoding: BufferEncoding,
    callback: TransformCallback,
  ): void {
    const buf =
      typeof chunk === 'string' ? Buffer.from(chunk, _encoding) : Buffer.from(chunk as Uint8Array);
    this.hash.update(buf);
    this.push(chunk);
    callback();
  }

  digestHex(): string {
    return this.hash.digest('hex');
  }
}

/**
 * Compute SHA-256 hex digest for a Uint8Array or Buffer
 */
export function sha256Hex(data: Uint8Array | Buffer): string {
  return createHash('sha256').update(Buffer.from(data)).digest('hex');
}
