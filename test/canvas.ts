/**
 * A stand-in for CanvasRenderingContext2D that records every call and every
 * property set. jsdom has no canvas, and the pieces only need these.
 */
export interface Recorded {
  op: string;
  args: unknown[];
}

export function recordingContext() {
  const calls: Recorded[] = [];
  const props: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };
  const target = {
    canvas: { width: 300, height: 150 },
    measureText: (text: string) => ({ width: text.length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  } as Record<string, unknown>;

  const ctx = new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      if (key in props) return props[key];
      return (...args: unknown[]) => {
        calls.push({ op: key, args });
      };
    },
    set(_, key: string, value) {
      props[key] = value;
      calls.push({ op: `set ${key}`, args: [value] });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  return { ctx, calls, props };
}

/** Every number passed to the context, so a test can check none is NaN or infinite. */
export function numbersIn(calls: Recorded[]): number[] {
  return calls.flatMap((c) => c.args.filter((a): a is number => typeof a === 'number'));
}
