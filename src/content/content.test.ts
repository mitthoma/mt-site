import { describe, expect, it } from 'vitest';
import { SITE_URL, getProject, projects, projectUrl } from './work';
import { missions, operationalMissions } from './missions';
import { SITE_IMAGE } from '@/lib/og';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (s: string) => ISO_DAY.test(s) && !Number.isNaN(Date.parse(s));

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
    expect(isDay(p.updated)).toBe(true);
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
      expect(isDay(e.date)).toBe(true);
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
    expect(SITE_URL).toBe('https://mitchell-codes.com');
    expect(projectUrl('grounded')).toBe('https://mitchell-codes.com/work/grounded');
  });
});

describe('home page project cards', () => {
  it('has unique names and a terminal for each card', () => {
    expect(new Set(missions.map((m) => m.codename)).size).toBe(missions.length);
    for (const m of missions) {
      expect(m.terminal.length).toBeGreaterThan(0);
      expect(m.role.trim()).not.toBe('');
      expect(m.tech.trim()).not.toBe('');
    }
  });

  it('links each card to a /work page that exists', () => {
    for (const m of missions) {
      if (!m.href) continue;
      const slug = m.href.replace(/^\/work\//, '');
      expect(m.href).toBe(`/work/${slug}`);
      expect(getProject(slug), m.href).toBeDefined();
    }
  });

  it('lists the running ones', () => {
    expect(operationalMissions.every((m) => m.status === 'operational')).toBe(true);
    expect(operationalMissions.length).toBe(missions.filter((m) => m.status === 'operational').length);
  });

  it('covers every /work project', () => {
    const linked = new Set(missions.map((m) => m.href));
    for (const p of projects) expect(linked.has(`/work/${p.slug}`), p.slug).toBe(true);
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
