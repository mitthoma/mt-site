import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLAYLIST, formatClock } from './playlist';
import { SONGS } from './visualizer/songs';

describe('PLAYLIST', () => {
  it('has a file in public/ for every track', () => {
    for (const t of PLAYLIST) {
      expect(t.src, t.title).toMatch(/^\/audio\/[\w-]+\.(m4a|mp3)$/);
      expect(fs.existsSync(path.join(process.cwd(), 'public', t.src)), t.src).toBe(true);
    }
  });

  it('has unique titles and files', () => {
    expect(new Set(PLAYLIST.map((t) => t.title)).size).toBe(PLAYLIST.length);
    expect(new Set(PLAYLIST.map((t) => t.src)).size).toBe(PLAYLIST.length);
  });

  it('matches the visualizer loudness data song for song (rerun scripts/visualizer-songs.py if not)', () => {
    expect(PLAYLIST.map((t) => t.title).sort()).toEqual(Object.keys(SONGS).sort());
  });

  it('keeps the one-line form scripts/visualizer-songs.py reads', () => {
    const source = fs.readFileSync(path.join(process.cwd(), 'src/app/components/playlist.ts'), 'utf8');
    const read = [...source.matchAll(/title:\s*"([^"]+)",\s*artist:\s*"[^"]+",\s*src:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]);
    expect(read).toEqual(PLAYLIST.map((t) => [t.title, t.src]));
  });
});

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [NaN, '0:00'],
    [0.9, '0:00'],
    [5, '0:05'],
    [59.99, '0:59'],
    [60, '1:00'],
    [170.19, '2:50'],
    [3600, '60:00'],
  ])('writes %s seconds as %s', (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});
