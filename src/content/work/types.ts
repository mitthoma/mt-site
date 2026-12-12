/**
 * Content model for /work/<slug>.
 *
 * Honesty rule: every figure was measured, and `figuresFrom` says when and
 * where. No targets and no projections. If it was not measured, it does not
 * go on the page.
 */

export interface Figure {
  value: string;
  label: string;
  /** one short sentence on how the number was counted */
  note: string;
}

export interface Lesson {
  /** what went wrong, and why */
  happened: string;
  /** what is different now */
  changed: string;
}

export interface LogEntry {
  date: string; // YYYY-MM-DD
  title: string;
  href?: string;
}

export interface Project {
  slug: string;
  name: string;
  /** one or two sentences, shown under the name and in link previews */
  summary: string;
  accent: string; // hex
  repo: string;
  live: string | null;
  updated: string; // YYYY-MM-DD
  why: string[]; // paragraphs
  how: string[]; // steps, in order
  figures: Figure[];
  figuresFrom: string;
  lessons: Lesson[];
  /** shipped work only, oldest first */
  log: LogEntry[];
  next: string | null;
  run: { code: string; note: string };
}
