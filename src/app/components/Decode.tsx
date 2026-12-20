"use client";

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * A label that decrypts left to right when its control is hovered or focused:
 * each letter cycles through cipher characters and settles on the real one.
 *
 * The real text is always in the page and is what a screen reader gets. The
 * cipher is an overlay with aria-hidden, laid over the real text (which turns
 * transparent while it runs), so the control never changes size. Nothing runs
 * unless `active` flips to true, and nothing runs at all with reduced motion.
 */
const GLYPHS = '0123456789ABCDEF#%&*+/<=>';
const FRAME_MS = 28;
const PER_CHAR = 2.2; // frames before each next letter settles

export default function Decode({ text, active }: { text: string; active: boolean }) {
  const [shown, setShown] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) return;
    let frame = 0;
    const total = Math.ceil(text.length * PER_CHAR) + 4;
    timer.current = setInterval(() => {
      frame += 1;
      const settled = Math.floor((frame - 3) / PER_CHAR);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        out += ch === ' ' || i < settled ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setShown(out);
      if (frame >= total) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        setShown(null);
      }
    }, FRAME_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      setShown(null);
    };
  }, [active, text]);

  return (
    <span className="mc-decode">
      <span style={shown ? { color: 'transparent' } : undefined}>{text}</span>
      {shown ? (
        <span className="mc-decode-overlay" aria-hidden="true">
          {shown}
        </span>
      ) : null}
    </span>
  );
}
