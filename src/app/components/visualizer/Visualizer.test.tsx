// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recordingContext } from '../../../../test/canvas';
import Visualizer from './Visualizer';
import { INK } from './kit';

type Props = Parameters<typeof Visualizer>[0];

function setup(overrides: Partial<Props> = {}) {
  const audio = document.createElement('audio');
  Object.defineProperty(audio, 'currentTime', { value: 42, writable: true });
  const audioRef = createRef<HTMLAudioElement>() as { current: HTMLAudioElement | null };
  audioRef.current = audio;
  const props: Props = {
    isOpen: true,
    onClose: vi.fn(),
    audioRef,
    isPlaying: false,
    title: 'Sentient',
    artist: 'Mitchell Thomas',
    trackNumber: 1,
    trackCount: 4,
    currentTime: 65,
    duration: 170.19,
    onPlayPause: vi.fn(),
    onNext: vi.fn(),
    onPrevious: vi.fn(),
    onSeek: vi.fn(),
    ...overrides,
  };
  const utils = render(<Visualizer {...props} />);
  return { ...utils, props, dialog: () => screen.getByRole('dialog') };
}

beforeEach(() => {
  // No canvas in jsdom: the drawing loop stays off unless a test turns it on.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  vi.useRealTimers();
  document.body.style.overflow = '';
  // jsdom has no Fullscreen API; tests that add one remove it here.
  delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled;
  delete (document as { fullscreenElement?: Element | null }).fullscreenElement;
  delete (HTMLElement.prototype as { requestFullscreen?: unknown }).requestFullscreen;
});

describe('Visualizer frame', () => {
  it('renders nothing while closed', () => {
    const { container } = setup({ isOpen: false });
    expect(container).toBeEmptyDOMElement();
  });

  it('is a labelled modal dialog that takes focus', () => {
    const { dialog } = setup();
    expect(dialog()).toHaveAttribute('aria-modal', 'true');
    expect(dialog()).toHaveAccessibleName('Music visualizer, playing Sentient');
    expect(dialog()).toHaveFocus();
  });

  it('shows the track, its number and who made it', () => {
    setup({ title: "Death's End", trackNumber: 4 });
    expect(screen.getByRole('heading', { level: 2, name: "Death's End" })).toBeInTheDocument();
    expect(screen.getByText('Track 4 of 4')).toBeInTheDocument();
    expect(screen.getByText('Written and produced by Mitchell Thomas')).toBeInTheDocument();
  });

  it('types the song as a shell command, slugged', () => {
    const { container } = setup({ title: "Death's End" });
    expect(container.querySelector('p[aria-hidden="true"]')).toHaveTextContent("mitchell@localhost:~/music$ play death-s-end");
  });

  it('shows elapsed and total time, and the seek bar reads both', () => {
    setup({ currentTime: 65, duration: 170.19 });
    expect(screen.getByText('1:05')).toBeInTheDocument();
    expect(screen.getByText('2:50')).toBeInTheDocument();
    const seek = screen.getByRole('slider', { name: 'Position in track' });
    expect(seek).toHaveAttribute('aria-valuetext', '1:05 of 2:50');
    expect(Number((seek as HTMLInputElement).value)).toBeCloseTo(65);
  });

  it('shows 0:00 for a track whose length is not known yet', () => {
    setup({ currentTime: 0, duration: NaN });
    expect(screen.getAllByText('0:00')).toHaveLength(2);
  });

  it('keeps the seek value inside the track', () => {
    setup({ currentTime: 500, duration: 100 });
    expect(Number((screen.getByRole('slider') as HTMLInputElement).value)).toBeCloseTo(100);
  });

  it('hides the page scroll while open and gives it back when closed', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = setup();
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});

describe('Visualizer controls', () => {
  it('wires the buttons to the player', () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Previous track' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next track' }));
    fireEvent.click(screen.getByRole('button', { name: /Close/ }));
    expect(props.onPrevious).toHaveBeenCalledTimes(1);
    expect(props.onPlayPause).toHaveBeenCalledTimes(1);
    expect(props.onNext).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('labels the play button by what it will do', () => {
    setup({ isPlaying: true });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('seeks to the chosen second', () => {
    const { props } = setup();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '120.5' } });
    expect(props.onSeek).toHaveBeenCalledTimes(1);
    expect(vi.mocked(props.onSeek).mock.calls[0][0]).toBeCloseTo(120.5);
  });

  it('has no full-screen button where the browser cannot do it', () => {
    setup();
    expect(screen.queryByRole('button', { name: /Full screen/ })).toBeNull();
  });
});

describe('Visualizer keys', () => {
  it('closes on Escape', () => {
    const { props, dialog } = setup();
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('plays and pauses on Space, without scrolling', () => {
    const { props, dialog } = setup();
    const ev = fireEvent.keyDown(dialog(), { key: ' ' });
    expect(props.onPlayPause).toHaveBeenCalledTimes(1);
    expect(ev).toBe(false); // default prevented
  });

  it('leaves Space to a focused button, so it is not pressed twice', () => {
    const { props } = setup();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Next track' }), { key: ' ' });
    expect(props.onPlayPause).not.toHaveBeenCalled();
  });

  it('changes track with the arrow keys', () => {
    const { props, dialog } = setup();
    fireEvent.keyDown(dialog(), { key: 'ArrowRight' });
    fireEvent.keyDown(dialog(), { key: 'ArrowLeft' });
    expect(props.onNext).toHaveBeenCalledTimes(1);
    expect(props.onPrevious).toHaveBeenCalledTimes(1);
  });

  it('leaves the arrow keys to the seek bar while it has focus', () => {
    const { props } = setup();
    const seek = screen.getByRole('slider');
    fireEvent.keyDown(seek, { key: 'ArrowRight' });
    fireEvent.keyDown(seek, { key: 'ArrowLeft' });
    expect(props.onNext).not.toHaveBeenCalled();
    expect(props.onPrevious).not.toHaveBeenCalled();
  });

  it('ignores F where full screen is not available', () => {
    const request = vi.fn();
    HTMLElement.prototype.requestFullscreen = request;
    const { dialog } = setup();
    fireEvent.keyDown(dialog(), { key: 'f' });
    expect(request).not.toHaveBeenCalled();
  });

  it('keeps Tab inside the dialog, both ways', () => {
    const { dialog } = setup();
    const stops = Array.from(dialog().querySelectorAll<HTMLElement>('button, input'));
    const first = stops[0];
    const last = stops[stops.length - 1];
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
    // From the dialog itself, Shift+Tab goes to the last control too.
    dialog().focus();
    fireEvent.keyDown(dialog(), { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('lets Tab move normally between controls in the middle', () => {
    const { dialog } = setup();
    const stops = Array.from(dialog().querySelectorAll<HTMLElement>('button, input'));
    stops[1].focus();
    const ev = fireEvent.keyDown(stops[1], { key: 'Tab' });
    expect(ev).toBe(true);
    expect(stops[1]).toHaveFocus();
  });
});

describe('Visualizer full screen', () => {
  function withFullscreen(active: Element | null = null) {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: active, writable: true });
    const request = vi.fn(() => Promise.resolve());
    const exit = vi.fn(() => Promise.resolve());
    HTMLElement.prototype.requestFullscreen = request;
    document.exitFullscreen = exit;
    return { request, exit };
  }

  it('offers a full-screen button and the F key where the browser can', () => {
    const { request } = withFullscreen();
    const { dialog } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Full screen/ }));
    fireEvent.keyDown(dialog(), { key: 'F' });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('leaves full screen instead when already in it, and Escape does not close', () => {
    const { exit, request } = withFullscreen(document.body);
    const { props, dialog } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Full screen/ }));
    expect(exit).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('leaves full screen when it closes', () => {
    const { exit } = withFullscreen(document.body);
    const { unmount } = setup();
    unmount();
    expect(exit).toHaveBeenCalled();
  });

  it('swallows a refused full-screen request', async () => {
    withFullscreen();
    HTMLElement.prototype.requestFullscreen = vi.fn(() => Promise.reject(new Error('denied')));
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Full screen/ }));
    await act(async () => {});
  });
});

describe('Visualizer controls fading', () => {
  it('fades the controls 2.8 s after the last movement while music plays, and brings them back', () => {
    vi.useFakeTimers();
    const { dialog } = setup({ isPlaying: true });
    expect(dialog()).not.toHaveClass('quiet');
    act(() => vi.advanceTimersByTime(2799));
    expect(dialog()).not.toHaveClass('quiet');
    act(() => vi.advanceTimersByTime(1));
    expect(dialog()).toHaveClass('quiet');
    fireEvent.pointerMove(dialog());
    expect(dialog()).not.toHaveClass('quiet');
  });

  it('never fades while paused', () => {
    vi.useFakeTimers();
    const { dialog } = setup({ isPlaying: false });
    act(() => vi.advanceTimersByTime(10_000));
    expect(dialog()).not.toHaveClass('quiet');
  });

  it('brings the controls back on a key press', () => {
    vi.useFakeTimers();
    const { dialog } = setup({ isPlaying: true });
    act(() => vi.advanceTimersByTime(3000));
    expect(dialog()).toHaveClass('quiet');
    fireEvent.keyDown(dialog(), { key: 'Shift' });
    expect(dialog()).not.toHaveClass('quiet');
  });
});

describe('Visualizer drawing loop', () => {
  let frames: FrameRequestCallback[];
  let observed: { disconnect: ReturnType<typeof vi.fn> }[];

  beforeEach(() => {
    frames = [];
    observed = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => recordingContext().ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(500);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = vi.fn();
        observe = vi.fn();
        constructor() {
          observed.push(this);
        }
      }
    );
  });

  /** Runs the next queued frame at the given time (ms). */
  const step = (now: number) => {
    const cb = frames.shift();
    if (!cb) throw new Error('no frame queued');
    act(() => cb(now));
  };

  it('sizes the canvas to its box and starts drawing', () => {
    const { container } = setup();
    const canvas = container.querySelector('canvas')!;
    expect(canvas.width).toBe(1000);
    expect(canvas.height).toBe(500);
    expect(frames).toHaveLength(1);
    step(performance.now() + 16);
    expect(frames).toHaveLength(1);
  });

  it('takes the accent of the song that is playing, and changes it with the song', () => {
    const { dialog, rerender, props } = setup({ title: 'Sentient' });
    step(performance.now() + 16);
    expect(dialog().style.getPropertyValue('--accent')).toBe(INK.amber);
    rerender(<Visualizer {...props} title="Neocortex" trackNumber={2} />);
    step(performance.now() + 32);
    expect(dialog().style.getPropertyValue('--accent')).toBe(INK.mint);
  });

  it('draws smaller when the machine cannot keep up, in two steps and no further', () => {
    const { container } = setup();
    const canvas = container.querySelector('canvas')!;
    let now = performance.now();
    const slowFrames = (n: number) => {
      for (let i = 0; i < n; i++) step((now += 40));
    };
    slowFrames(120);
    expect(canvas.width).toBe(750);
    slowFrames(120);
    expect(canvas.width).toBe(500);
    slowFrames(120);
    expect(canvas.width).toBe(500);
  });

  it('keeps full size when frames are quick', () => {
    const { container } = setup();
    const canvas = container.querySelector('canvas')!;
    let now = performance.now();
    for (let i = 0; i < 240; i++) step((now += 16));
    expect(canvas.width).toBe(1000);
  });

  it('stops the loop and the resize watcher when it closes', () => {
    const { unmount } = setup();
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(observed[0].disconnect).toHaveBeenCalled();
  });
});
