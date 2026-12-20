import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit tests. Pure logic runs in Node; anything that touches the DOM opts in
// with a `// @vitest-environment jsdom` line at the top of the test file.
export default defineConfig({
  // tsconfig says "jsx": "preserve" for Next; tests need it compiled.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
    // CSS modules resolve to their plain class names, so tests can check state classes.
    css: { include: [/\.module\.css$/], modules: { classNameStrategy: 'non-scoped' } },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        // Generated loudness data (scripts/visualizer-songs.py).
        'src/app/components/visualizer/songs.ts',
        // Share images are rendered by next/og at the edge; e2e checks they answer.
        'src/app/**/opengraph-image.tsx',
        'src/**/*.d.ts',
      ],
      // Two points under what the suite reached when these were set (lines
      // 96.6, statements 95.1, functions 96.6, branches 91.7). Raise them as
      // coverage grows; do not lower them to get a change through.
      thresholds: { lines: 94, statements: 93, functions: 94, branches: 89 },
    },
  },
});
