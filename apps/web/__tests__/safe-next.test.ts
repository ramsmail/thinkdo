import { describe, it, expect } from 'vitest';
import { safeNextPath } from '@/lib/auth/safe-next';

describe('safeNextPath', () => {
  it('falls back to /inbox when next is missing', () => {
    expect(safeNextPath(null)).toBe('/inbox');
    expect(safeNextPath(undefined)).toBe('/inbox');
    expect(safeNextPath('')).toBe('/inbox');
  });

  it('allows the allowlisted in-app paths', () => {
    expect(safeNextPath('/inbox')).toBe('/inbox');
    expect(safeNextPath('/reset-password')).toBe('/reset-password');
  });

  it('rejects absolute and protocol-relative URLs', () => {
    expect(safeNextPath('https://evil.example')).toBe('/inbox');
    expect(safeNextPath('//evil.example')).toBe('/inbox');
    expect(safeNextPath('javascript:alert(1)')).toBe('/inbox');
  });

  it('rejects unknown paths', () => {
    expect(safeNextPath('/settings')).toBe('/inbox');
    expect(safeNextPath('/reset-password/../inbox')).toBe('/inbox');
  });
});
