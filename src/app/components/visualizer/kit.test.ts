import { describe, expect, it } from 'vitest';
import { INK, RGB, Song, clamp, mix, moment, place, random, rgba, smooth, turn, type V3 } from './kit';
import { RATE, SONGS, type SongData } from './songs';

const b64 = (bytes: number[]) => Buffer.from(Uint8Array.from(bytes)).toString('base64');
const data = (low: number[], mid = low, high = low, duration = low.length / RATE): SongData => ({
  duration,
  sections: [1],
  low: b64(low),
  mid: b64(mid),
  high: b64(high),
});

describe('colour helpers', () => {
  it('writes rgba with the alpha clamped to 0..1 and three decimals', () => {
    expect(rgba([1, 2, 3], 0.5)).toBe('rgba(1,2,3,0.500)');
    expect(rgba([1, 2, 3], -2)).toBe('rgba(1,2,3,0.000)');
    expect(rgba([1, 2, 3], 7)).toBe('rgba(1,2,3,1.000)');
    expect(rgba(RGB.amber, 1 / 3)).toBe('rgba(255,209,102,0.333)');
  });

  it('mixes two colours linearly', () => {
    expect(mix([0, 0, 0], [100, 200, 50], 0)).toEqual([0, 0, 0]);
    expect(mix([0, 0, 0], [100, 200, 50], 1)).toEqual([100, 200, 50]);
    expect(mix([0, 0, 0], [100, 200, 50], 0.5)).toEqual([50, 100, 25]);
  });

  it('keeps the tokens in step with globals.css', () => {
    expect(INK.amber).toBe('#ffd166');
    expect(INK.mint).toBe('#7cf5b8');
    expect(INK.bg).toBe('#050506');
    const hex = (c: number[]) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    expect(hex(RGB.amber)).toBe(INK.amber);
    expect(hex(RGB.mint)).toBe(INK.mint);
    expect(hex(RGB.text)).toBe(INK.text);
    expect(hex(RGB.muted)).toBe(INK.muted);
    expect(hex(RGB.line3)).toBe(INK.line3);
  });
});

describe('clamp and smooth', () => {
  it('clamps to 0..1 by default and to any range when given', () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(2)).toBe(1);
    expect(clamp(15, 10, 12)).toBe(12);
    expect(clamp(5, 10, 12)).toBe(10);
  });

  it('eases from 0 to 1 between its edges', () => {
    expect(smooth(0, 1, -1)).toBe(0);
    expect(smooth(0, 1, 0)).toBe(0);
    expect(smooth(0, 1, 0.5)).toBe(0.5);
    expect(smooth(0, 1, 1)).toBe(1);
    expect(smooth(0, 1, 9)).toBe(1);
    expect(smooth(2, 4, 2.5)).toBeCloseTo(0.15625);
    // Slow at the ends, fast in the middle.
    expect(smooth(0, 1, 0.1)).toBeLessThan(0.1);
    expect(smooth(0, 1, 0.9)).toBeGreaterThan(0.9);
  });
});

describe('random', () => {
  it('gives the same sequence for the same seed', () => {
    const a = random(1701);
    const b = random(1701);
    expect(Array.from({ length: 50 }, a)).toEqual(Array.from({ length: 50 }, b));
  });

  it('gives different sequences for different seeds', () => {
    const a = random(1);
    const b = random(2);
    expect(Array.from({ length: 10 }, a)).not.toEqual(Array.from({ length: 10 }, b));
  });

  it('stays in [0, 1) and spreads out evenly', () => {
    const r = random(42);
    const values = Array.from({ length: 10_000 }, r);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
    const buckets = new Array(10).fill(0);
    for (const v of values) buckets[Math.floor(v * 10)]++;
    for (const n of buckets) expect(n).toBeGreaterThan(850);
  });

  it('treats negative and fractional seeds as unsigned 32-bit', () => {
    expect(random(-1)()).toBe(random(0xffffffff)());
  });
});

describe('turn and place', () => {
  const close = (a: V3, b: V3) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 10));

  it('leaves a point alone with no yaw or pitch', () => {
    close(turn([1, 2, 3], 0, 0), [1, 2, 3]);
  });

  it('turns a quarter about the vertical axis', () => {
    close(turn([1, 0, 0], Math.PI / 2, 0), [0, 0, -1]);
    close(turn([0, 0, 1], Math.PI / 2, 0), [1, 0, 0]);
  });

  it('tips toward the viewer by pitch', () => {
    close(turn([0, 1, 0], 0, Math.PI / 2), [0, 0, 1]);
  });

  it('keeps distances from the middle', () => {
    const p: V3 = [0.3, -0.7, 1.1];
    const q = turn(p, 1.234, -0.567);
    expect(Math.hypot(...q)).toBeCloseTo(Math.hypot(...p), 10);
  });

  it('projects the middle depth at one unit per unit', () => {
    expect(place([1, 1, 0], 100, 50, 10)).toEqual({ x: 110, y: 40, k: 1, z: 0 });
  });

  it('draws nearer points bigger and further ones smaller', () => {
    const near = place([1, 0, 1], 0, 0, 10);
    const far = place([1, 0, -1], 0, 0, 10);
    expect(near.k).toBeCloseTo(6 / 5);
    expect(far.k).toBeCloseTo(6 / 7);
    expect(near.x).toBeGreaterThan(far.x);
    expect(place([1, 0, 1], 0, 0, 10, 11).k).toBeCloseTo(1.1);
  });
});

describe('Song', () => {
  it('decodes each band and reads levels 0..1', () => {
    const song = new Song(data([0, 255, 51], [255, 0, 0], [10, 20, 30], 0.375));
    expect(song.duration).toBe(0.375);
    expect(song.sections).toEqual([1]);
    expect(song.level('low', 0)).toBe(0);
    expect(song.level('low', 1 / RATE)).toBe(1);
    expect(song.level('low', 2 / RATE)).toBeCloseTo(0.2);
    expect(song.level('mid', 0)).toBe(1);
    expect(song.level('high', 2 / RATE)).toBeCloseTo(30 / 255);
  });

  it('interpolates between readings', () => {
    const song = new Song(data([0, 255]));
    expect(song.level('low', 0.5 / RATE)).toBeCloseTo(0.5);
    expect(song.level('low', 0.25 / RATE)).toBeCloseTo(0.25);
  });

  it('holds the first and last readings outside the song', () => {
    const song = new Song(data([51, 102, 204]));
    expect(song.level('low', -10)).toBeCloseTo(0.2);
    expect(song.level('low', 1e6)).toBeCloseTo(0.8);
    expect(song.level('low', 2 / RATE)).toBeCloseTo(0.8);
  });

  it('is found by title, and is null for a song with no data', () => {
    expect(Song.for('Sentient')).toBeInstanceOf(Song);
    expect(Song.for('Sentient')?.duration).toBe(SONGS.Sentient.duration);
    expect(Song.for('Not a song')).toBeNull();
  });
});

describe('moment', () => {
  it('breathes on its own for a song with no data', () => {
    const m = moment(null, 12, true, 800, 600, 0, 0.016, false);
    expect(m).toMatchObject({ W: 800, H: 600, at: 12, progress: 0, low: 0.4, mid: 0.4, rise: 0, playing: true, song: null });
    expect(m.high).toBeCloseTo(0.24);
    const later = moment(null, 0, false, 1, 1, Math.PI / 0.8, 0, false);
    expect(later.low).toBeCloseTo(0.55);
  });

  it('reads the song at the given time and how far through it is', () => {
    const song = new Song(data([0, 255, 255, 255], [0, 0, 255, 255], [255, 255, 255, 255], 0.5));
    const m = moment(song, 0.25, true, 10, 10, 1, 0.016, false);
    expect(m.progress).toBe(0.5);
    expect(m.low).toBe(1);
    expect(m.mid).toBe(1);
    expect(m.high).toBe(1);
    expect(m.song).toBe(song);
    expect(moment(song, 99, true, 10, 10, 1, 0, false).progress).toBe(1);
    expect(moment(song, -1, true, 10, 10, 1, 0, false).progress).toBe(0);
  });

  it('measures how sharply the middle rose over half a second, only while playing', () => {
    const mid = [0, 0, 0, 0, 0, 0, 0, 0, 255, 255];
    const song = new Song(data(mid, mid, mid, 10 / RATE));
    expect(moment(song, 1, true, 1, 1, 0, 0, false).rise).toBe(1);
    expect(moment(song, 1, false, 1, 1, 0, 0, false).rise).toBe(0);
    expect(moment(song, 0.25, true, 1, 1, 0, 0, false).rise).toBe(0);
    // A fall is not a rise.
    const down = new Song(data([255, 255, 255, 255, 255, 0], [255, 255, 255, 255, 255, 0]));
    expect(moment(down, 5 / RATE, true, 1, 1, 0, 0, false).rise).toBe(0);
  });

  it('passes the frame details through', () => {
    const m = moment(null, 0, false, 1, 2, 3, 0.25, true);
    expect(m).toMatchObject({ W: 1, H: 2, t: 3, dt: 0.25, still: true, playing: false });
  });
});
