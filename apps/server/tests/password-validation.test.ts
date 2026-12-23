
import { describe, expect, it } from 'vitest';
import { passwordSchema } from '../src/utils/password-validation.js';

describe('Password validation', () => {
  it('accepts a password with at least 8 characters', () => {
    expect(passwordSchema.safeParse('Password123').success).toBe(true);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(passwordSchema.safeParse('Pass123').success).toBe(false);
  });

  it('accepts exactly 72 UTF-8 bytes', () => {
    expect(passwordSchema.safeParse('a'.repeat(72)).success).toBe(true);
  });

  it('rejects more than 72 UTF-8 bytes', () => {
    expect(passwordSchema.safeParse('a'.repeat(73)).success).toBe(false);
  });

  it('accepts multibyte characters within the 72-byte limit', () => {
    expect(passwordSchema.safeParse('é'.repeat(36)).success).toBe(true);
  });

  it('rejects multibyte characters exceeding the 72-byte limit', () => {
    expect(passwordSchema.safeParse('é'.repeat(37)).success).toBe(false);
  });
});
