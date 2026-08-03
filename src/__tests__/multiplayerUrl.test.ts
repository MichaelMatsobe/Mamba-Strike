import { describe, it, expect } from 'vitest';
import { resolveServerUrl } from '../multiplayerClient';

describe('resolveServerUrl', () => {
  it('falls back to the local dev server when unset', () => {
    expect(resolveServerUrl()).toBe('http://localhost:3001');
    expect(resolveServerUrl('')).toBe('http://localhost:3001');
    expect(resolveServerUrl('   ')).toBe('http://localhost:3001');
  });

  it('uses an explicit server URL', () => {
    expect(resolveServerUrl('https://arena.mambastrike.example')).toBe(
      'https://arena.mambastrike.example',
    );
  });

  it('trims surrounding whitespace', () => {
    expect(resolveServerUrl('   http://game.local  ')).toBe('http://game.local');
  });

  it('strips trailing slashes', () => {
    expect(resolveServerUrl('https://arena.example/')).toBe('https://arena.example');
    expect(resolveServerUrl('https://arena.example///')).toBe('https://arena.example');
  });
});
