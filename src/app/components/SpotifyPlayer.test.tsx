// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { SONGS } from './visualizer/songs';

// The visualizer is a canvas piece tested on its own; here it is a stand-in
// that shows what the player hands it.
vi.mock('next/dynamic', async () => {
  const { createElement: h } = await import('react');
  type StubProps = { title: string; isPlaying: boolean; trackNumber: number; onClose: () => void; onNext: () => void; onSeek: (s: number) => void };
  return {
    default: () =>
      function VisualizerStub(props: StubProps) {
        return h(
          'div',
          { role: 'dialog', 'aria-label': 'visualizer stub', 'data-title': props.title, 'data-playing': String(props.isPlaying), 'data-track': props.trackNumber },
          h('button', { onClick: props.onClose }, 'stub close'),
          h('button', { onClick: props.onNext }, 'stub next'),
          h('button', { onClick: () => props.onSeek(12) }, 'stub seek')
        );
      },
  };
});

import AudioPlayer from './SpotifyPlayer';

const TRACKS = ['Sentient', 'Neocortex', 'Terminal', "Death's End"];
let play: Mock<() => Promise<void>>;
let pause: Mock<() => void>;

beforeEach(() => {
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause);
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
});

const open = () => fireEvent.click(screen.getByRole('button', { name: 'Open audio player' }));
const player = () => screen.getByRole('region', { name: 'Music player' });
const audio = () => document.querySelector('audio')!;
const nowPlaying = () => within(player()).getByText((_, el) => el?.className === 'nowTitle').textContent;

function loadMetadata(duration: number) {
  Object.defineProperty(audio(), 'duration', { configurable: true, value: duration });
  act(() => {
    audio().dispatchEvent(new Event('loadedmetadata'));
  });
}

function timeUpdate(seconds: number) {
  Object.defineProperty(audio(), 'currentTime', { configurable: true, writable: true, value: seconds });
  act(() => {
    audio().dispatchEvent(new Event('timeupdate'));
  });
}

describe('AudioPlayer closed', () => {
  it('shows only the button that opens it, and one audio element', () => {
    render(<AudioPlayer />);
    expect(screen.getByRole('button', { name: 'Open audio player' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Music player' })).toBeNull();
    expect(document.querySelectorAll('audio')).toHaveLength(1);
    expect(audio().getAttribute('src')).toBe('/audio/track2.m4a');
  });

  it('opens from the button', () => {
    render(<AudioPlayer />);
    open();
    expect(player()).toBeInTheDocument();
  });

  it('opens on right-click too', () => {
    render(<AudioPlayer />);
    const ev = fireEvent.contextMenu(screen.getByRole('button', { name: 'Open audio player' }));
    expect(ev).toBe(false);
    expect(player()).toBeInTheDocument();
  });

  it('opens when the mobile menu asks it to', () => {
    const { rerender } = render(<AudioPlayer expandedFromMenu={false} />);
    expect(screen.queryByRole('region')).toBeNull();
    rerender(<AudioPlayer expandedFromMenu />);
    expect(player()).toBeInTheDocument();
  });
});

describe('AudioPlayer open', () => {
  it('lists every track in order, with the first one current', () => {
    render(<AudioPlayer />);
    open();
    expect(within(player()).getByText('4 tracks')).toBeInTheDocument();
    const items = within(player()).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(TRACKS.map((t, i) => `0${i + 1}${t}`));
    expect(within(items[0]).getByRole('button')).toHaveAttribute('aria-current', 'true');
    expect(within(items[1]).getByRole('button')).not.toHaveAttribute('aria-current');
    expect(nowPlaying()).toBe('Sentient');
    expect(within(player()).getByText('Mitchell Thomas')).toBeInTheDocument();
  });

  it('has loudness data for every track, so each gets its own visualizer piece', () => {
    for (const t of TRACKS) expect(SONGS[t], t).toBeDefined();
  });

  it('plays and pauses', async () => {
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(within(player()).getByText('playing')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(within(player()).queryByText('playing')).toBeNull();
  });

  it('goes back to Play when the browser refuses to play, without an unhandled rejection', async () => {
    play.mockImplementation(() => Promise.reject(new DOMException('no codec', 'NotSupportedError')));
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('goes back to Play when a song ends', async () => {
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await act(async () => {});
    act(() => {
      audio().dispatchEvent(new Event('ended'));
    });
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('moves to the next track and starts it a moment later', async () => {
    vi.useFakeTimers();
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Next track' }));
    expect(nowPlaying()).toBe('Neocortex');
    expect(audio().getAttribute('src')).toBe('/audio/track1.m4a');
    expect(play).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('wraps around at both ends', () => {
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Previous track' }));
    expect(nowPlaying()).toBe("Death's End");
    fireEvent.click(screen.getByRole('button', { name: 'Next track' }));
    expect(nowPlaying()).toBe('Sentient');
  });

  it('plays a track picked from the list, and does nothing when the current one is picked', async () => {
    vi.useFakeTimers();
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: /Terminal/ }));
    expect(nowPlaying()).toBe('Terminal');
    expect(screen.getByRole('button', { name: /Terminal/ })).toHaveAttribute('aria-current', 'true');
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Terminal/ }));
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('shows the length once it is known and keeps time as it plays', () => {
    render(<AudioPlayer />);
    open();
    const seek = screen.getByRole('slider', { name: 'Position in track' });
    expect(seek).toBeDisabled();
    expect(within(player()).getAllByText('0:00')).toHaveLength(2);
    loadMetadata(170.19);
    expect(seek).toBeEnabled();
    expect(within(player()).getByText('2:50')).toBeInTheDocument();
    timeUpdate(61.9);
    expect(within(player()).getByText('1:01')).toBeInTheDocument();
    expect(seek).toHaveAttribute('aria-valuetext', '1:01 of 2:50');
  });

  it('shows the length when the browser read it before the player was ready', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(1);
    vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(99);
    render(<AudioPlayer />);
    open();
    expect(within(player()).getByText('1:39')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Position in track' })).toBeEnabled();
  });

  it('ignores a length that is not a number yet', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(1);
    vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(Infinity);
    render(<AudioPlayer />);
    open();
    expect(screen.getByRole('slider', { name: 'Position in track' })).toBeDisabled();
  });

  it('seeks when the bar is moved', () => {
    render(<AudioPlayer />);
    open();
    loadMetadata(200);
    timeUpdate(0);
    fireEvent.change(screen.getByRole('slider', { name: 'Position in track' }), { target: { value: '90' } });
    expect(audio().currentTime).toBeCloseTo(90);
    expect(within(player()).getByText('1:30')).toBeInTheDocument();
  });

  it('resets the clock when the track changes', () => {
    render(<AudioPlayer />);
    open();
    loadMetadata(170);
    timeUpdate(30);
    fireEvent.click(screen.getByRole('button', { name: 'Next track' }));
    expect(within(player()).getAllByText('0:00')).toHaveLength(2);
  });

  it('closes and tells the page', () => {
    const onClose = vi.fn();
    render(<AudioPlayer onClose={onClose} />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Close the music player' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region', { name: 'Music player' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Open audio player' })).toBeInTheDocument();
  });

  it('closes without a callback too', () => {
    render(<AudioPlayer />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Close the music player' }));
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('AudioPlayer and the visualizer', () => {
  it('opens the visualizer for the current track and closes it again', () => {
    render(<AudioPlayer />);
    open();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Open visualizer/ }));
    const viz = screen.getByRole('dialog', { name: 'visualizer stub' });
    expect(viz).toHaveAttribute('data-title', 'Sentient');
    expect(viz).toHaveAttribute('data-track', '1');
    expect(viz).toHaveAttribute('data-playing', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'stub close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('follows the player when the visualizer changes track or seeks', () => {
    render(<AudioPlayer />);
    open();
    loadMetadata(170);
    fireEvent.click(screen.getByRole('button', { name: /Open visualizer/ }));
    fireEvent.click(screen.getByRole('button', { name: 'stub next' }));
    expect(screen.getByRole('dialog')).toHaveAttribute('data-title', 'Neocortex');
    loadMetadata(170);
    timeUpdate(0);
    fireEvent.click(screen.getByRole('button', { name: 'stub seek' }));
    expect(audio().currentTime).toBe(12);
  });
});
