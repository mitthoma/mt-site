// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { BANDS, REACTS_TO_MUSIC, WAVE, listenTo, read, wake } from './audio';

describe('audio (live listening is switched off)', () => {
  it('is off, by the owner\'s choice', () => {
    expect(REACTS_TO_MUSIC).toBe(false);
  });

  it('exposes the band and wave sizes the pieces were written for', () => {
    expect(BANDS).toBe(96);
    expect(WAVE).toBe(256);
  });

  it('never makes an AudioContext or reroutes the player, so the sound is untouched', () => {
    const Ctor = vi.fn();
    vi.stubGlobal('AudioContext', Ctor);
    const el = document.createElement('audio');
    expect(listenTo(el)).toBe(false);
    expect(Ctor).not.toHaveBeenCalled();
  });

  it('reads nothing when nothing is listening', () => {
    const bands = new Float32Array(BANDS).fill(0.5);
    const wave = new Float32Array(WAVE).fill(0.5);
    expect(read(bands, wave)).toBe(false);
    expect(bands.every((v) => v === 0.5)).toBe(true);
    expect(wave.every((v) => v === 0.5)).toBe(true);
  });

  it('wake does nothing without a context', () => {
    expect(() => wake()).not.toThrow();
  });
});
