"use client";

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useActive } from '../hooks/useActive';

/**
 * A nightshift run, typed out line by line. The numbers are from a real run:
 * pq-tracker issue #10 on December 5, 2026. See /work/nightshift.
 */
const CODE_LINES = [
  "$ gh workflow run nightshift.yml -f issue=10",
  "[pick]    issue #10 · written and labeled by the owner",
  "[budget]  $5.00 per run · $50.00 per month",
  "",
  "[agent]   claude code · headless · no write token",
  "[agent]   8 turns · 1 tool call refused",
  "[agent]   2 files · +234 lines · 144 of them tests",
  "",
  "[check]   npm run lint ........ ok   2s",
  "[check]   npm test ............ ok   2s",
  "[check]   npm run build ....... ok  12s",
  "[check]   npm run typecheck ... ok   1s",
  "",
  "[ledger]  new dependencies 0 · repeated blocks 0 · TODOs 0",
  "[guard]   protected paths touched: none",
  "[cost]    $0.30 of $5.00",
  "",
  "[publish] pull request #12 opened",
  "[publish] cannot merge · waiting for a person",
  "$ _",
];

const CHAR_MS = 24;
const LINE_PAUSE_MS = 420;
const EMPTY_LINE_MS = 120;
const HOLD_MS = 9000;

export default function TerminalSimulation() {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const active = useActive(rootRef);
  const [state, setState] = useState<{ line: number; char: number }>({ line: 0, char: 0 });
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // One timer alive at a time; runs only while on screen and the tab is visible.
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let line = 0;
    let char = 0;
    const tick = () => {
      if (line >= CODE_LINES.length) {
        timer = setTimeout(() => { line = 0; char = 0; setState({ line, char }); tick(); }, HOLD_MS);
        return;
      }
      const current = CODE_LINES[line];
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
  }, [active]);

  const done = reduced || state.line >= CODE_LINES.length;
  const lines = done
    ? CODE_LINES
    : CODE_LINES.slice(0, state.line + 1).map((l, i) => (i === state.line ? l.slice(0, state.char) : l));
  const cursorOn = !done && state.char < (CODE_LINES[state.line]?.length ?? 0);

  // Keep the newest line in view. Only when a new line starts (not per
  // character) — reading scrollHeight forces layout, and the old version did
  // it on every keystroke for the life of the page.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollHeight - el.clientHeight > 0) el.scrollTop = el.scrollHeight;
  }, [state.line, done]);

  return (
    <div ref={rootRef} style={{
      background: '#0a0a0a',
      border: '1px solid rgba(255,255,255,0.28)',
      borderRadius: 0,
      overflow: 'hidden',
      fontFamily: 'monospace',
      position: 'relative'
    }}>
      {/* Terminal Header */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        padding: '0.6rem 0.9rem',
        borderBottom: '1px solid rgba(255,255,255,0.18)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <i className="mc-led" style={{ background: '#00ff66', boxShadow: '0 0 6px #00ff66' }} aria-hidden="true" />
        <span className="inst-tele" style={{ marginLeft: '0.5rem' }}>
          TTY <b>01</b> · nightshift — mitchell@localhost
        </span>
        <span className="inst-tele" style={{ marginLeft: 'auto' }}><span className="acc">●</span> LIVE</span>
      </div>

      {/* Terminal Content */}
      <div
        ref={scrollRef}
        aria-live="off"
        style={{
          padding: '1.5rem',
          height: 'var(--term-h, 500px)',
          overflowY: 'auto',
          color: '#00ff00',
          fontSize: '0.875rem',
          lineHeight: '1.6',
          fontFamily: 'Courier New, monospace'
        }}
        className="hide-scrollbar mission-term"
      >
        {lines.map((line, index) => (
          <div key={index} style={{ marginBottom: '0.25rem', minHeight: '1.6em', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {line || ''}
            {index === state.line && cursorOn && (
              <span style={{
                display: 'inline-block',
                width: '8px',
                height: '1em',
                background: '#00ff00',
                animation: 'blink 1s infinite',
                marginLeft: '2px'
              }} />
            )}
          </div>
        ))}

        <style jsx>{`
          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0; }
          }

          .hide-scrollbar {
            scrollbar-width: none; /* Firefox */
            -ms-overflow-style: none; /* IE and Edge */
          }

          .hide-scrollbar::-webkit-scrollbar {
            display: none; /* Chrome, Safari, Opera */
          }
        `}</style>
      </div>
    </div>
  );
}
