"use client";

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * The lattice field behind every page: a grid of fine cross marks, barely
 * there, that brightens in a soft circle around the pointer. One fixed
 * element, two background layers and a mask. JS only moves the circle, at
 * most once a frame, and only for a mouse when motion is allowed. Touch
 * screens and reduced motion get the still grid.
 */
export default function Field() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    if (prefersReducedMotion()) return;

    let raf = 0;
    let x = 0;
    let y = 0;
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty('--fx', `${x}px`);
        el.style.setProperty('--fy', `${y}px`);
        el.dataset.lit = '';
      });
    };
    const onLeave = () => {
      delete el.dataset.lit;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <div ref={ref} className="field" aria-hidden="true" />;
}
