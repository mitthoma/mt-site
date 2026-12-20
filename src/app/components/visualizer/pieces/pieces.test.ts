// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { INK, Song, moment } from '../kit';
import { SONGS } from '../songs';
import { pieceFor } from './index';
import { numbersIn, recordingContext } from '../../../../../test/canvas';

// The pieces are drawn on a recording context: these tests check that every
// song's piece runs through its whole song without throwing or handing the
// canvas a NaN, and that it draws the same way every time. They say nothing
// about how it looks.

const TITLES = Object.keys(SONGS);
const SIZES: [number, number][] = [
  [1280, 720],
  [390, 844],
  [1920, 1080],
];

beforeEach(() => {
  // Offscreen canvases (the cross-mark field) get a recording context too.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => recordingContext().ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>
  );
});

function run(title: string, opts: { W: number; H: number; playing: boolean; still: boolean; frames: number; song?: Song | null }) {
  const piece = pieceFor(title);
  const song = opts.song === undefined ? Song.for(title) : opts.song;
  const { ctx, calls } = recordingContext();
  const duration = song?.duration ?? 60;
  const bad: string[] = [];
  let drawn = 0;
  for (let f = 0; f < opts.frames; f++) {
    // Walk the whole song, past both ends, at a steady frame time.
    const at = -1 + ((duration + 2) * f) / (opts.frames - 1);
    const t = opts.still ? 0 : f / 60;
    piece.draw(ctx, moment(song, at, opts.playing, opts.W, opts.H, t, 1 / 60, opts.still));
    for (const n of numbersIn(calls)) if (!Number.isFinite(n)) bad.push(`frame ${f} at ${at.toFixed(2)}s`);
    drawn += calls.length;
    calls.length = 0;
  }
  return { piece, bad, drawn };
}

describe('pieceFor', () => {
  it('gives each song its own piece with a site accent colour', () => {
    const accents = Object.fromEntries(TITLES.map((t) => [t, pieceFor(t).accent]));
    expect(accents).toEqual({
      Sentient: INK.amber,
      Neocortex: INK.mint,
      Terminal: INK.mint,
      "Death's End": INK.amber,
    });
  });

  it('makes a new piece each time, so state never leaks between openings', () => {
    expect(pieceFor('Sentient')).not.toBe(pieceFor('Sentient'));
  });

  it("falls back to Sentient's piece for a song it does not know", () => {
    const frame = (title: string) => {
      const { ctx, calls } = recordingContext();
      pieceFor(title).draw(ctx, moment(Song.for('Sentient'), 30, true, 800, 600, 1, 1 / 60, false));
      return JSON.stringify(calls);
    };
    expect(pieceFor('Unknown song').accent).toBe(INK.amber);
    expect(frame('Unknown song')).toBe(frame('Sentient'));
  });
});

describe.each(TITLES)('%s piece', (title) => {
  it.each(SIZES)('draws its whole song at %ix%i while playing, with only finite numbers', (W, H) => {
    const { bad, drawn } = run(title, { W, H, playing: true, still: false, frames: 90 });
    expect(bad).toEqual([]);
    expect(drawn).toBeGreaterThan(90);
  });

  it('draws while paused', () => {
    const { bad, drawn } = run(title, { W: 1280, H: 720, playing: false, still: false, frames: 30 });
    expect(bad).toEqual([]);
    expect(drawn).toBeGreaterThan(0);
  });

  it('draws with reduced motion (time stands still)', () => {
    const { bad, drawn } = run(title, { W: 1280, H: 720, playing: true, still: true, frames: 30 });
    expect(bad).toEqual([]);
    expect(drawn).toBeGreaterThan(0);
  });

  it('draws without loudness data, breathing on its own', () => {
    const { bad, drawn } = run(title, { W: 800, H: 600, playing: true, still: false, frames: 30, song: null });
    expect(bad).toEqual([]);
    expect(drawn).toBeGreaterThan(0);
  });

  it('draws the same frames on every visit', () => {
    const frames = () => {
      const piece = pieceFor(title);
      const song = Song.for(title);
      const { ctx, calls } = recordingContext();
      for (let f = 0; f < 20; f++) piece.draw(ctx, moment(song, 10 + f * 0.5, true, 1024, 768, f / 60, 1 / 60, false));
      return JSON.stringify(calls);
    };
    expect(frames()).toBe(frames());
  });

  it('copes with a frame that took a long time and a window that is tiny', () => {
    const piece = pieceFor(title);
    const { ctx, calls } = recordingContext();
    piece.draw(ctx, moment(Song.for(title), 20, true, 40, 30, 5, 0.05, false));
    piece.draw(ctx, moment(Song.for(title), 20.5, true, 40, 30, 5.5, 0, false));
    expect(numbersIn(calls).every(Number.isFinite)).toBe(true);
  });
});
