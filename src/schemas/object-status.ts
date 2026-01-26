/**
 * Object status schema for Zod validation.
 */
import { z } from 'zod';
import { ObjectStatus } from '../types.js';

/**
 * Zod schema for object status enum.
 * Bound to core ObjectStatus enum for type safety.
 */
export const ObjectStatusSchema = z.nativeEnum(ObjectStatus);
