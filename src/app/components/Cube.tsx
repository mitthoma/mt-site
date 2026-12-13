"use client";

import { Fragment, useEffect, useRef } from "react";
import { useActive } from '../hooks/useActive';

/**
 * The hero figure: a wireframe cube with a fine face grid, an inner
 * wireframe turning the other way, and a perspective grid floor. Rotation
 * is CSS keyframes. JS only adds pointer tilt, and only while the cube is
 * on screen, the tab is visible, and motion is allowed.
 */
export default function Cube() {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const active = useActive(rootRef);

  useEffect(() => {
    const scene = sceneRef.current;
    const root = rootRef.current;
    if (!scene || !root) return;
    const stage = root.querySelector('.flex-container') as HTMLElement | null;
    stage?.style.setProperty('--inst-play', active ? 'running' : 'paused');
    if (!active) return;

    const host = (root.closest('section, header, div.relative') as HTMLElement | null) ?? root;
    let raf = 0, tx = 0, ty = 0;
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      ty = ((e.clientX - r.left) / r.width - 0.5) * 24;
      tx = -((e.clientY - r.top) / r.height - 0.5) * 24;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        scene.style.setProperty('--tilt-x', `${tx.toFixed(2)}deg`);
        scene.style.setProperty('--tilt-y', `${ty.toFixed(2)}deg`);
      });
    };
    const onLeave = () => { scene.style.setProperty('--tilt-x', '0deg'); scene.style.setProperty('--tilt-y', '0deg'); };
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      onLeave();
    };
  }, [active]);

  const faces = ['front', 'back', 'right', 'left', 'top', 'bottom'];

  return (
    <Fragment>
      <div className="cube-container" ref={rootRef} aria-hidden="true">
        <div className="flex-container">
          <div className="core-stage">
            <div className="core-grid" />
            <div className="core-rig" ref={sceneRef}>
              <div className="scene main">
                <div className="cube">
                  {faces.map((f) => (
                    <div key={f} className={`cube-face ${f}`} />
                  ))}
                  <div className="cube-inner"><i /><i /><i /><i /><i /><i /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
}
