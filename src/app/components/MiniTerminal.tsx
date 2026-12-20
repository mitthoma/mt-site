"use client";

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { useActive } from '../hooks/useActive';
import styles from './MiniTerminal.module.css';

interface MiniTerminalProps {
  codeLines: string[];
  title?: string;
}

const CHAR_MS = 20;
const LINE_PAUSE_MS = 300;
const EMPTY_LINE_MS = 50;
const HOLD_MS = 6000;

/**
 * Types `codeLines` out character by character, then holds and replays.
 *
 * Perf notes: a single setTimeout chain drives the whole animation (one timer
 * live at a time, one state update per tick), and it only runs while the card
 * is on screen and the tab is visible. The previous version scheduled a timer
 * per character per card via effect deps, ~50 React renders/s per card for the
 * life of the page. With reduced motion the full text renders immediately.
 */
export default function MiniTerminal({ codeLines, title = "terminal" }: MiniTerminalProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const active = useActive(rootRef);
  const [state, setState] = useState<{ line: number; char: number }>({ line: 0, char: 0 });
  // Read after mount, not during render: the server cannot know, and reading it
  // during render made the first client render differ from the server HTML
  // (a hydration error) for anyone with reduced motion on.
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let line = 0;
    let char = 0;

    const tick = () => {
      if (line >= codeLines.length) {
        timer = setTimeout(() => { line = 0; char = 0; setState({ line, char }); tick(); }, HOLD_MS);
        return;
      }
      const current = codeLines[line];
      if (char < current.length) {
        char += 1;
        setState({ line, char });
        timer = setTimeout(tick, CHAR_MS);
      } else {
        timer = setTimeout(() => { line += 1; char = 0; setState({ line, char }); tick(); }, current.length === 0 ? EMPTY_LINE_MS : LINE_PAUSE_MS);
      }
    };

    setState({ line, char });
    tick();
    return () => { if (timer) clearTimeout(timer); };
  }, [active, codeLines]);

  const done = reduced || state.line >= codeLines.length;
  const lines = done
    ? codeLines
    : codeLines.slice(0, state.line + 1).map((l, i) => (i === state.line ? l.slice(0, state.char) : l));
  const cursorOn = !done && state.char < (codeLines[state.line]?.length ?? 0);

  return (
    <div ref={rootRef} className={styles.term}>
      <div className={styles.bar}>
        <i className={styles.led} aria-hidden="true" />
        <span className={styles.title}>{title}</span>
      </div>

      <div aria-live="off" className={styles.screen}>
        {lines.map((line, index) => {
          const command = /^[$>] /.test(codeLines[index] ?? '');
          return (
            <div key={index} className={command ? styles.cmd : styles.out}>
              {command ? (
                <>
                  <span className={styles.prompt}>{line.slice(0, 1)}</span>
                  {line.slice(1)}
                </>
              ) : (
                line || ''
              )}
              {index === state.line && cursorOn && <span className={styles.cursor} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
