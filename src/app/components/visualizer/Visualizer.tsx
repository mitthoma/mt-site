"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { BANDS, REACTS_TO_MUSIC, WAVE, listenTo, read, wake } from './audio';
import { Scene, type Look, type Sound } from './scene';
import styles from './Visualizer.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** The player's own <audio> element. The visualizer listens to it and never makes a second one. */
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  title: string;
  artist: string;
  trackNumber: number;
  trackCount: number;
  currentTime: number;
  duration: number;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (seconds: number) => void;
}

const clock = (seconds: number) => {
  if (!seconds || Number.isNaN(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
};

/** The three looks, in the order the button steps through them. */
const NEXT: Record<Look, Look> = { night: 'haze', haze: 'machine', machine: 'night' };
const NAMES: Record<Look, string> = { night: 'Night', haze: 'Haze', machine: 'Machine' };

/** How long the controls stay after the last movement, while music is playing. */
const CONTROLS_LINGER_MS = 2800;

/**
 * A full-screen scene drawn from whatever the site's player is playing.
 * `scene.ts` says what is in the picture. This file is the frame around it:
 * the listening, the loop, the controls and the keys.
 */
export default function Visualizer({ isOpen, onClose, audioRef, isPlaying, title, artist, trackNumber, trackCount, currentTime, duration, onPlayPause, onNext, onPrevious, onSeek }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [look, setLook] = useState<Look>('night');
  const [controls, setControls] = useState(true);
  const [canFill, setCanFill] = useState(false);
  // The loop reads these without restarting when they change.
  const live = useRef({ look, isPlaying });
  live.current = { look, isPlaying };

  // Listen to the element that is playing now. A new track is a new element, so this runs again.
  useEffect(() => {
    if (isOpen && audioRef.current) listenTo(audioRef.current);
  }, [isOpen, audioRef, trackNumber]);

  useEffect(() => {
    if (!isOpen) return;
    setCanFill(typeof document !== 'undefined' && document.fullscreenEnabled === true);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    const onVisible = () => { if (document.visibilityState === 'visible') wake(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('visibilitychange', onVisible);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [isOpen]);

  // The drawing loop.
  useEffect(() => {
    if (!isOpen || !canvas.current) return;
    const el = canvas.current;
    const g = el.getContext('2d');
    if (!g) return;
    const scene = new Scene();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const heard = { bands: new Float32Array(BANDS), wave: new Float32Array(WAVE) };
    const sound: Sound = { bands: new Float32Array(BANDS), wave: new Float32Array(WAVE), bass: 0, mid: 0, high: 0, level: 0, pulse: 0, beat: 0, hat: 0, kicks: 0 };
    // For finding the hits: what each end of the sound was a frame ago, and how much it usually moves.
    const lowBefore = new Float32Array(14);
    const highBefore = new Float32Array(32);
    let lowUsual = 0.4;
    let highUsual = 0.4;
    let sinceKick = 1;
    let sinceHat = 1;
    let width = 0;
    let height = 0;

    // Dropped a step if this machine cannot keep up, so it stays smooth before it stays sharp.
    let quality = 1;
    let slow = 0;
    let counted = 0;
    const fit = () => {
      // Sharper than this costs more than it shows on a scene made of murk.
      const scale = Math.min(window.devicePixelRatio || 1, 1.75) * quality;
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.round(width * scale);
      el.height = Math.round(height * scale);
      g.setTransform(scale, 0, 0, scale, 0, 0);
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(el);

    let frame = 0;
    let before = performance.now();
    const start = before;
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - before) / 1000));
      before = now;
      // The browser's frame time can be a moment earlier than the time the loop was started at.
      const t = Math.max(0, (now - start) / 1000);
      const listening = REACTS_TO_MUSIC && live.current.isPlaying && read(heard.bands, heard.wave);
      for (let i = 0; i < BANDS; i++) {
        // With nothing playing the city still breathes, slowly, so the screen is never dead.
        // With nothing to follow, the city keeps one steady level: lit, and drifting a little so it is not frozen.
        const idle = 0.4 + 0.13 * Math.sin(t * 0.5 + i * 0.37) * Math.sin(t * 0.19 + i * 0.11);
        const target = listening ? heard.bands[i] : idle;
        const rate = target > sound.bands[i] ? (still ? 4 : 22) : (still ? 1.5 : 5);
        sound.bands[i] += (target - sound.bands[i]) * Math.min(1, dt * rate);
      }
      for (let i = 0; i < WAVE; i++) {
        const target = listening ? heard.wave[i] : 0.05 * Math.sin(i * 0.11 + t * 1.3) * Math.sin(i * 0.023 - t * 0.4);
        sound.wave[i] += (target - sound.wave[i]) * (listening ? 1 : Math.min(1, dt * 6));
      }
      let bass = 0, mid = 0, high = 0, level = 0;
      for (let i = 0; i < BANDS; i++) {
        level += sound.bands[i];
        if (i < 12) bass += sound.bands[i];
        else if (i >= 24 && i < 56) mid += sound.bands[i];
        if (i >= 60) high += sound.bands[i];
      }
      sound.bass = bass / 12;
      sound.mid = mid / 32;
      sound.high = high / (BANDS - 60);
      sound.level = level / BANDS;
      // A kick is the low end jumping by much more than it usually does from one frame to the next.
      // A hat or a snare is the same thing at the top. Both are found in the raw sound, before smoothing.
      let lowJump = 0;
      let highJump = 0;
      if (listening) {
        for (let i = 0; i < 14; i++) { lowJump += Math.max(0, heard.bands[i] - lowBefore[i]); lowBefore[i] = heard.bands[i]; }
        for (let i = 0; i < 32; i++) { highJump += Math.max(0, heard.bands[64 + i] - highBefore[i]); highBefore[i] = heard.bands[64 + i]; }
      }
      sinceKick += dt;
      sinceHat += dt;
      // Never more than about three a second, however fast the track: the whole city answers each one.
      if (lowJump > lowUsual * 1.9 + 0.3 && sinceKick > 0.34) {
        sound.beat = 1;
        sound.kicks++;
        sound.pulse = Math.min(1, 0.45 + lowJump / (lowUsual * 5 + 1.2));
        sinceKick = 0;
      }
      if (highJump > highUsual * 1.9 + 0.35 && sinceHat > 0.09) {
        sound.hat = 1;
        sinceHat = 0;
      }
      lowUsual += (lowJump - lowUsual) * Math.min(1, dt * 1.2);
      highUsual += (highJump - highUsual) * Math.min(1, dt * 1.2);
      sound.beat = Math.max(0, sound.beat - dt * 3.3);
      sound.hat = Math.max(0, sound.hat - dt * 6);
      sound.pulse = Math.max(0, sound.pulse - dt * 1.6);

      scene.draw(g, width, height, t, dt, sound, live.current.look, still);
      // Two seconds of mostly slow frames, and the picture is drawn smaller and scaled up.
      counted++;
      if (dt > 0.03) slow++;
      if (counted >= 120) {
        if (slow > 72 && quality > 0.5) {
          quality = quality > 0.75 ? 0.75 : 0.5;
          fit();
        }
        counted = slow = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [isOpen]);

  // Controls fade while music plays and nothing is touched. Any movement, key or focus brings them back.
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
  const stir = useCallback(() => {
    // If the browser put the sound to sleep, any touch wakes it.
    wake();
    setControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (live.current.isPlaying && !root.current?.querySelector(':focus-visible')) setControls(false);
    }, CONTROLS_LINGER_MS);
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    stir();
    return () => clearTimeout(hideTimer.current);
  }, [isOpen, isPlaying, stir]);

  const fill = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void root.current?.requestFullscreen?.().catch(() => {});
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    stir();
    const onControl = event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement;
    if (event.key === 'Escape') {
      // In full screen the browser uses Escape to leave it. The next press closes.
      if (!document.fullscreenElement) onClose();
    } else if (event.key === ' ' && !onControl) {
      event.preventDefault();
      onPlayPause();
    } else if (event.key === 'ArrowRight' && !(event.target instanceof HTMLInputElement)) onNext();
    else if (event.key === 'ArrowLeft' && !(event.target instanceof HTMLInputElement)) onPrevious();
    else if (event.key.toLowerCase() === 'm') setLook((l) => NEXT[l]);
    else if (event.key.toLowerCase() === 'f' && canFill) fill();
    else if (event.key === 'Tab') {
      // Keep the Tab key inside the visualizer while it covers the page.
      const stops = Array.from(root.current?.querySelectorAll<HTMLElement>('button, input') ?? []);
      if (stops.length === 0) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  };

  if (!isOpen) return null;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return (
    <div
      ref={root}
      className={`${styles.root} ${styles[look]} ${controls ? '' : styles.quiet}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Music visualizer, playing ${title}`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerMove={stir}
      onPointerDown={stir}
    >
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      <div className={styles.lines} aria-hidden="true" />

      <div className={`${styles.top} ${styles.fades}`}>
        <p className={styles.prompt} aria-hidden="true">
          mitchell@localhost:<span>~/music</span>$ play {slug}
        </p>
        <div className={styles.actions}>
          <button type="button" className={`${styles.button} ${styles.lookButton}`} onClick={() => setLook(NEXT[look])} title="Switch look (M)" aria-label={`Look: ${NAMES[look]}. Switch to ${NAMES[NEXT[look]]}.`}>
            <i aria-hidden="true" />{NAMES[look]}
          </button>
          {canFill && (
            <button type="button" className={`${styles.button} ${styles.fill}`} onClick={fill} title="Full screen (F)">
              <i aria-hidden="true" />Full screen
            </button>
          )}
          <button type="button" className={styles.button} onClick={onClose} title="Close (Esc)">
            <i aria-hidden="true" />Close
          </button>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={styles.now}>
          <p className={styles.count}>Track {trackNumber} of {trackCount}</p>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.artist}>Written and produced by {artist}</p>
        </div>
        <div className={`${styles.transport} ${styles.fades}`}>
          <button type="button" className={styles.round} onClick={onPrevious} aria-label="Previous track">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14M19 5 9 12l10 7V5Z" /></svg>
          </button>
          <button type="button" className={`${styles.round} ${styles.play}`} onClick={onPlayPause} aria-label={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z" /></svg>}
          </button>
          <button type="button" className={styles.round} onClick={onNext} aria-label="Next track">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5v14M5 5l10 7-10 7V5Z" /></svg>
          </button>
        </div>
      </div>

      <div className={`${styles.seek} ${styles.fades}`}>
        <span>{clock(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(event) => onSeek(Number(event.target.value))}
          aria-label="Position in track"
          aria-valuetext={`${clock(currentTime)} of ${clock(duration)}`}
          style={{ ['--played' as string]: `${duration ? (currentTime / duration) * 100 : 0}%` }}
        />
        <span>{clock(duration)}</span>
      </div>
    </div>
  );
}
