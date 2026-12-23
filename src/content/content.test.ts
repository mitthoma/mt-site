import { describe, expect, it } from 'vitest';
import { getProject, projects, projectUrl } from './work';
import { workCards } from './workCards';
import { BOOKING_URL, consultingPackages, consultingReasons } from './consulting';
import { isIsoDay } from '@/lib/dates';
import { SITE_IMAGE } from '@/lib/og';


describe('work projects', () => {
  it('has unique, URL-safe slugs', () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(projects.map((p) => [p.slug, p] as const))('%s has everything its page renders', (_, p) => {
    expect(p.name.trim()).not.toBe('');
    expect(p.summary.trim().length).toBeGreaterThan(20);
    expect(p.accent).toMatch(/^#[0-9a-f]{6}$/i);
    expect(p.repo).toMatch(/^https:\/\/github\.com\/mitthoma\/[\w.-]+$/);
    if (p.live !== null) expect(p.live).toMatch(/^https:\/\//);
    expect(isIsoDay(p.updated)).toBe(true);
    expect(p.why.length).toBeGreaterThan(0);
    expect(p.how.length).toBeGreaterThan(0);
    expect(p.figures.length).toBeGreaterThan(0);
    for (const f of p.figures) {
      expect(f.value.trim()).not.toBe('');
      expect(f.label.trim()).not.toBe('');
      expect(f.note.trim()).not.toBe('');
    }
    expect(new Set(p.figures.map((f) => f.label)).size).toBe(p.figures.length);
    expect(p.figuresFrom.trim()).not.toBe('');
    expect(p.lessons.length).toBeGreaterThan(0);
    for (const l of p.lessons) {
      expect(l.happened.trim()).not.toBe('');
      expect(l.changed.trim()).not.toBe('');
    }
    expect(p.run.code.trim()).not.toBe('');
    expect(p.run.note.trim()).not.toBe('');
  });

  it.each(projects.map((p) => [p.slug, p] as const))('%s has a shipped log, oldest first, with valid dates and https links', (_, p) => {
    expect(p.log.length).toBeGreaterThan(0);
    for (const e of p.log) {
      expect(isIsoDay(e.date)).toBe(true);
      expect(e.title.trim()).not.toBe('');
      if (e.href) expect(e.href).toMatch(/^https:\/\//);
    }
    const dates = p.log.map((e) => e.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('finds a project by slug and nothing for an unknown slug', () => {
    expect(getProject('pq-tracker')?.name).toBe('Post-Quantum Tracker');
    expect(getProject('nope')).toBeUndefined();
    expect(getProject('')).toBeUndefined();
  });

  it('builds absolute project URLs', () => {
    expect(projectUrl('grounded')).toBe('https://mitchell-codes.com/work/grounded');
  });
});

describe('home page project cards', () => {
  it('has unique names and a terminal for each card', () => {
    expect(new Set(workCards.map((c) => c.name)).size).toBe(workCards.length);
    for (const c of workCards) {
      expect(c.terminal.length).toBeGreaterThan(0);
      expect(c.role.trim()).not.toBe('');
      expect(c.tech.trim()).not.toBe('');
    }
  });

  it('links each card to a /work page that exists, under the same name', () => {
    for (const c of workCards) {
      const slug = c.href.replace(/^\/work\//, '');
      expect(c.href).toBe(`/work/${slug}`);
      expect(getProject(slug)?.name, c.href).toBe(c.name);
    }
  });

  it('covers every /work project', () => {
    const linked = new Set(workCards.map((c) => c.href));
    for (const p of projects) expect(linked.has(`/work/${p.slug}`), p.slug).toBe(true);
  });
});

describe('consulting', () => {
  it('prices every package in whole dollars, with line items', () => {
    expect(new Set(consultingPackages.map((p) => p.name)).size).toBe(consultingPackages.length);
    for (const p of consultingPackages) {
      expect(p.price, p.name).toMatch(/^((From )?\$\d{1,3}(,\d{3})*)$/);
      expect(p.terms.trim()).not.toBe('');
      expect(p.includes.length).toBeGreaterThan(0);
      for (const item of p.includes) expect(item.trim()).not.toBe('');
    }
  });

  it('books over https, or not at all yet', () => {
    if (BOOKING_URL !== null) expect(BOOKING_URL).toMatch(/^https:\/\//);
  });

  it('links a reason only to a /work page that exists', () => {
    for (const r of consultingReasons) {
      if (r.link) expect(getProject(r.link.href.replace('/work/', '')), r.link.href).toBeDefined();
    }
  });
});

describe('share image', () => {
  it('is the 1200×630 root image with alt text', () => {
    expect(SITE_IMAGE).toEqual({
      url: '/opengraph-image',
      width: 1200,
      height: 630,
      alt: expect.stringContaining('Mitchell Thomas'),
    });
  });
});
