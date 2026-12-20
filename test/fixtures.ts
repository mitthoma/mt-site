import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * A throwaway project root with its own src/content. Modules that read
 * content resolve their paths from process.cwd() when they load, so tests
 * point cwd here and import them fresh.
 */
export function makeSite(files: Record<string, string>): { root: string; remove: () => void } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-site-'));
  for (const [rel, body] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return { root, remove: () => fs.rmSync(root, { recursive: true, force: true }) };
}

export function post(front: Record<string, unknown>, body = 'Some words here.'): string {
  const lines = Object.entries(front).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  return `---\n${lines.join('\n')}\n---\n${body}\n`;
}
