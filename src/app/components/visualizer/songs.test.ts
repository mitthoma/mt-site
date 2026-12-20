import { describe, expect, it } from 'vitest';
import { RATE, SONGS } from './songs';

const decode = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

describe('songs.ts (generated loudness data)', () => {
  it('reads eight times a second', () => {
    expect(RATE).toBe(8);
  });

  it('has the four songs the player plays', () => {
    expect(Object.keys(SONGS).sort()).toEqual(["Death's End", 'Neocortex', 'Sentient', 'Terminal']);
  });

  describe.each(Object.entries(SONGS))('%s', (_, song) => {
    it('has a positive duration', () => {
      expect(song.duration).toBeGreaterThan(0);
    });

    it('has three bands of valid base64, one reading per 1/8 s of the song', () => {
      const bands = [song.low, song.mid, song.high].map((b) => {
        expect(b).toMatch(/^[A-Za-z0-9+/]*={0,2}$/);
        return decode(b);
      });
      const n = bands[0].length;
      for (const band of bands) expect(band.length).toBe(n);
      expect(Math.abs(n - song.duration * RATE)).toBeLessThanOrEqual(1);
    });

    it('is not silent in every band', () => {
      for (const b of [song.low, song.mid, song.high]) expect(Math.max(...decode(b))).toBeGreaterThan(0);
    });

    it('has section changes in order, inside the song', () => {
      expect(song.sections.length).toBeGreaterThan(0);
      for (let i = 0; i < song.sections.length; i++) {
        expect(song.sections[i]).toBeGreaterThan(0);
        expect(song.sections[i]).toBeLessThanOrEqual(song.duration);
        if (i > 0) expect(song.sections[i]).toBeGreaterThan(song.sections[i - 1]);
      }
    });
  });
});
