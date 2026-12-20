import { describe, expect, it } from 'vitest';
import { formatDay, isIsoDay, todayIso, utcDay } from './dates';

describe('isIsoDay', () => {
  it.each(['2026-10-24', '2026-01-01', '2024-02-29'])('accepts %s', (s) => {
    expect(isIsoDay(s)).toBe(true);
  });

  it.each([
    ['a day that does not exist', '2026-13-45'],
    ['day-month-year', '24/10/2026'],
    ['a time on the end', '2026-10-24T10:00'],
    ['a short year', '26-10-24'],
    ['an empty string', ''],
  ])('refuses %s', (_, s) => {
    expect(isIsoDay(s)).toBe(false);
  });

  it.each([
    ['a Date (what YAML makes of an unquoted day)', new Date('2026-10-24')],
    ['a number', 20261024],
    ['undefined', undefined],
    ['null', null],
  ])('refuses %s', (_, v) => {
    expect(isIsoDay(v)).toBe(false);
  });
});

describe('utcDay', () => {
  it('is midnight UTC on that day', () => {
    expect(utcDay('2026-11-02').toISOString()).toBe('2026-11-02T00:00:00.000Z');
    expect(utcDay('2026-11-02').toUTCString()).toBe('Mon, 02 Nov 2026 00:00:00 GMT');
  });
});

describe('todayIso', () => {
  it('is the UTC calendar day', () => {
    expect(todayIso(new Date('2026-12-20T23:59:59Z'))).toBe('2026-12-20');
    expect(todayIso(new Date('2026-12-21T00:00:00Z'))).toBe('2026-12-21');
  });

  it('defaults to now', () => {
    expect(todayIso()).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe('formatDay', () => {
  it('writes the short month, the day and the year', () => {
    expect(formatDay('2026-01-01')).toBe('Jan 1, 2026');
    expect(formatDay('2026-12-31')).toBe('Dec 31, 2026');
  });

  it('never shifts the day, whatever the zone', () => {
    expect(formatDay('2026-10-24')).toBe('Oct 24, 2026');
  });
});
