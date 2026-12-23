// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockIntersectionObserver, mockMatchMedia, setVisibility } from '../../../test/dom';
import AboutSection from './AboutSection';
import ConsultingSection from './ConsultingSection';
import WorkSection from './WorkSection';
import Globe from './Globe';
import HomeBanner from './HomeBanner';
import LatticeCube from './LatticeCube';
import Resume from './Resume';
import { BOOKING_URL, CONSULTING_PATH, consultingPackages, consultingReasons, freeAudit } from '@/content/consulting';

let io: ReturnType<typeof mockIntersectionObserver>;

beforeEach(() => {
  io = mockIntersectionObserver();
});

afterEach(() => {
  vi.useRealTimers();
  setVisibility('visible');
});

describe('HomeBanner', () => {
  it('names the person and the role, with the three calls to action', () => {
    mockMatchMedia();
    render(<HomeBanner />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mitchell Thomas');
    expect(screen.getByText(/Senior Full-Stack & AI Engineer/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See the work' })).toHaveAttribute('href', '#work');
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/mitchellthecoder');
  });
});

describe('AboutSection', () => {
  it('has its heading, the stack and the writing list', () => {
    mockMatchMedia();
    render(<AboutSection />);
    expect(screen.getByRole('region', { name: 'Not without someone checking' })).toBeInTheDocument();
    expect(screen.getByText('Languages and frameworks')).toBeInTheDocument();
    const writing = screen.getByRole('heading', { name: 'Writing' }).parentElement!;
    const links = within(writing).getAllByRole('link');
    expect(links).toHaveLength(6);
    for (const a of links) {
      expect(a).toHaveAttribute('target', '_blank');
      expect(a.getAttribute('href')).toMatch(/^https:\/\//);
    }
  });
});

describe('ConsultingSection', () => {
  it('sits at the address people are sent to', () => {
    render(<ConsultingSection />);
    expect(`/#${screen.getByRole('region', { name: 'AI that has to pay for itself' }).id}`).toBe(CONSULTING_PATH);
  });

  it('shows every package with its price, what it covers and its line items', () => {
    render(<ConsultingSection />);
    const items = Array.from(screen.getByRole('list', { name: 'Packages' }).children) as HTMLElement[];
    expect(items).toHaveLength(consultingPackages.length);
    consultingPackages.forEach((p, i) => {
      expect(within(items[i]).getByRole('heading', { level: 3 })).toHaveTextContent(p.name);
      for (const text of [p.price, p.terms, ...p.includes]) expect(items[i]).toHaveTextContent(text);
    });
  });

  it('leads with the free audit, booked on the calendar or through the form', () => {
    render(<ConsultingSection />);
    expect(screen.getByRole('heading', { name: freeAudit.name })).toBeInTheDocument();
    const book = screen.getByRole('link', { name: 'Book your free AI audit' });
    expect(book).toHaveAttribute('href', BOOKING_URL ?? '#contact');
    expect(book.getAttribute('target')).toBe(BOOKING_URL ? '_blank' : null);
  });

  it('gives the reasons', () => {
    render(<ConsultingSection />);
    for (const r of consultingReasons) expect(screen.getByText(r.title)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See how that works' })).toHaveAttribute('href', '/work/nightshift');
  });
});

describe('Resume', () => {
  it('lists work and education, newest first, marking what is current', () => {
    render(<Resume />);
    expect(screen.getByRole('region', { name: 'Work and education' })).toBeInTheDocument();
    const roles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(roles).toEqual(['Senior Full-Stack Engineer', 'Tech Lead & Co-Founder', 'Web Developer', 'B.S. Computer Science']);
    const entries = screen.getAllByRole('heading', { level: 3 }).map((h) => h.closest('li')!);
    expect(entries.map((li) => li.classList.contains('jobNow'))).toEqual([true, true, false, false]);
  });
});

describe('WorkSection', () => {
  it('shows a card per project, linked to its page, and a link to all work', () => {
    mockMatchMedia();
    const { container } = render(<WorkSection />);
    expect(container.querySelectorAll('article')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'Post-Quantum Tracker' })).toHaveAttribute('href', '/work/pq-tracker');
    expect(screen.getByRole('link', { name: /All work/ })).toHaveAttribute('href', '/work');
  });

  it('lights the card border where a mouse is, and ignores touch', () => {
    mockMatchMedia();
    const { container } = render(<WorkSection />);
    const card = container.querySelector('article')!;
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50 } as DOMRect);
    const target = card.querySelector('p')!;
    fireEvent.pointerMove(target, { pointerType: 'touch', clientX: 130, clientY: 80 });
    expect(card.style.getPropertyValue('--mx')).toBe('');
    fireEvent.pointerMove(target, { pointerType: 'mouse', clientX: 130, clientY: 80 });
    expect(card.style.getPropertyValue('--mx')).toBe('30px');
    expect(card.style.getPropertyValue('--my')).toBe('30px');
  });

  it('ignores the pointer between cards', () => {
    mockMatchMedia();
    const { container } = render(<WorkSection />);
    const grid = container.querySelector('article')!.parentElement!;
    expect(() => fireEvent.pointerMove(grid, { pointerType: 'mouse', clientX: 1, clientY: 1 })).not.toThrow();
  });
});

describe('Globe', () => {
  const caption = (c: HTMLElement) => c.querySelector('p[aria-hidden="true"] strong')!.textContent;

  it('gives screen readers the whole list, and shows one area at a time', () => {
    mockMatchMedia();
    const { container } = render(<Globe />);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Agents: Orchestration, tool use, a person who signs off');
    expect(caption(container)).toBe('Agents');
    expect(container.querySelectorAll('.lit')).toHaveLength(1);
  });

  it('moves to the next area every 3.6 s while on screen, wrapping round, and pauses off screen', () => {
    vi.useFakeTimers();
    mockMatchMedia();
    const { container } = render(<Globe />);
    const wrap = container.firstElementChild as HTMLElement;
    expect(wrap.style.getPropertyValue('--play')).toBe('paused');
    act(() => io.show(true));
    expect(wrap.style.getPropertyValue('--play')).toBe('running');
    act(() => vi.advanceTimersByTime(3600));
    expect(caption(container)).toBe('Evals');
    act(() => vi.advanceTimersByTime(3600 * 5));
    expect(caption(container)).toBe('Agents');
    act(() => io.show(false));
    act(() => vi.advanceTimersByTime(3600 * 3));
    expect(caption(container)).toBe('Agents');
  });
});

describe('LatticeCube', () => {
  let frames: Map<number, FrameRequestCallback>;
  let id: number;
  let now: number;

  beforeEach(() => {
    frames = new Map();
    id = 0;
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.set(++id, cb);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (n: number) => frames.delete(n));
  });

  const advance = (ms: number, step = 50) => {
    for (let t = 0; t < ms; t += step) {
      now += step;
      const pending = [...frames.entries()];
      frames.clear();
      for (const [, cb] of pending) cb(now);
    }
  };
  const allD = (c: HTMLElement) => Array.from(c.querySelectorAll('path')).map((p) => p.getAttribute('d') ?? '');

  it('is decorative SVG, drawn on the server too, with no NaN in any path', () => {
    mockMatchMedia();
    const { container } = render(<LatticeCube />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    const d = allD(container);
    expect(d.length).toBeGreaterThan(5);
    for (const path of d) {
      expect(path).not.toBe('');
      expect(path).not.toMatch(/NaN|Infinity/);
    }
  });

  it('turns and draws a new lit path through the lattice while on screen', () => {
    mockMatchMedia();
    const { container } = render(<LatticeCube />);
    const before = allD(container).join('|');
    act(() => io.show(true));
    advance(500);
    const after = allD(container);
    expect(after.join('|')).not.toBe(before);
    // Long enough for several draw, hold and fade cycles.
    advance(20_000, 100);
    for (const path of allD(container)) expect(path).not.toMatch(/NaN|Infinity/);
    const head = container.querySelector('circle')!;
    expect(head.getAttribute('cx')).not.toMatch(/NaN/);
  });

  it('stops while off screen or in a hidden tab', () => {
    mockMatchMedia();
    render(<LatticeCube />);
    act(() => io.show(true));
    expect(frames.size).toBe(1);
    act(() => io.show(false));
    expect(frames.size).toBe(0);
    act(() => io.show(true));
    expect(frames.size).toBe(1);
    act(() => setVisibility('hidden'));
    expect(frames.size).toBe(0);
    act(() => setVisibility('visible'));
    expect(frames.size).toBe(1);
  });

  it('leans toward a mouse over the hero and back when it leaves', () => {
    mockMatchMedia(['(pointer: fine)']);
    const { container } = render(
      <header data-hero>
        <LatticeCube />
      </header>
    );
    const hero = container.querySelector('[data-hero]') as HTMLElement;
    vi.spyOn(hero, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1000, height: 600 } as DOMRect);
    act(() => io.show(true));
    advance(100);
    const still = allD(container)[0];
    fireEvent.pointerMove(hero, { clientX: 1000, clientY: 0 });
    advance(1000);
    const leaned = allD(container)[0];
    expect(leaned).not.toBe(still);
    fireEvent.pointerLeave(hero);
    advance(1000);
    for (const path of allD(container)) expect(path).not.toMatch(/NaN/);
  });

  it('holds one still frame with reduced motion', () => {
    mockMatchMedia([REDUCED]);
    const { container } = render(<LatticeCube />);
    act(() => io.show(true));
    expect(frames.size).toBe(0);
    expect(io.instances).toHaveLength(0);
    expect(allD(container).length).toBeGreaterThan(5);
  });

  it('cleans up when unmounted', () => {
    mockMatchMedia(['(pointer: fine)']);
    const { unmount } = render(<LatticeCube />);
    act(() => io.show(true));
    unmount();
    expect(frames.size).toBe(0);
    expect(io.instances[0].disconnect).toHaveBeenCalled();
  });
});
