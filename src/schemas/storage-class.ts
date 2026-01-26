/**
 * Storage class schema for Zod validation.
 */
import { z } from 'zod';
import { StorageClass } from '../types.js';

/**
 * Zod schema for storage class enum.
 * Bound to core StorageClass enum for type safety.
 */
export const StorageClassSchema = z.nativeEnum(StorageClass);
