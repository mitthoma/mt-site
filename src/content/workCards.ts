/**
 * The project cards in the home page's Selected work section: a name, one
 * line on what it does, the stack, and the lines typed into the card's
 * terminal. Each card links to its /work/<slug> page (src/content/work/).
 */

export interface WorkCard {
  /** shown as the card title; the same as the project's name on /work */
  name: string;
  /** one line on what the system does */
  role: string;
  tech: string;
  /** the /work/<slug> page */
  href: string;
  /** lines typed into the card's mini terminal */
  terminal: string[];
}

export const workCards: WorkCard[] = [
  {
    name: 'Post-Quantum Tracker',
    role: 'A daily public scan of well-known websites: which ones accept a post-quantum key exchange, by name, with every result committed to git.',
    tech: 'TypeScript, Node 24, Next.js, GitHub Actions',
    href: '/work/pq-tracker',
    terminal: [
      '$ node scanner/scan.ts --host www.chase.com github.com',
      'pq          www.chase.com  X25519MLKEM768',
      'classical   github.com  refused: handshake failure',
      '$ node scanner/scan.ts',
      '438 of 492 accept · 53 do not · 1 unreachable',
      'wrote latest.json, history.json, changes.json',
    ],
  },
  {
    name: 'nightshift',
    role: 'Runs one coding agent per issue against a real repo. Pull requests only, a person merges, and every run is logged in public with what it cost.',
    tech: 'TypeScript, GitHub Actions, Claude Code, OIDC',
    href: '/work/nightshift',
    terminal: [
      '$ gh workflow run nightshift.yml -f issue=10',
      '[pick]    issue #10 · written and labeled by owner',
      '[agent]   8 turns · $0.30 · 1 tool call refused',
      '[checks]  lint ok · test ok · build ok · typecheck ok',
      '[guard]   2 files · none protected',
      '[publish] pull request #12 opened · waiting for a person',
    ],
  },
  {
    name: 'Data Centers Near Me',
    role: 'A map of every mapped U.S. data center, and how the counties around them compare with the rest on sixteen measures from federal sources.',
    tech: 'TypeScript, Next.js, MapLibre, Python, GitHub Actions',
    href: '/work/datacentersnearme',
    terminal: [
      '$ node scripts/refresh-check.mjs',
      'Data centers        updated',
      '  1,837 running (was 1,836)',
      '  5 added, 2 removed, 10 edited',
      'Census measures     unchanged',
      'Electricity (EIA)   unchanged',
      'Jobs and pay (BLS)  unchanged',
    ],
  },
  {
    name: 'Grounded',
    role: 'Answers questions about these projects using only exact quotes from their own docs, each shown in its source. Declines when the docs do not say.',
    tech: 'TypeScript, Node.js, PostgreSQL with pgvector, Nuxt, Jest',
    href: '/work/grounded',
    terminal: [
      '> What does nightshift cost per merged change?',
      'search    98 passages in 9 documents',
      'quote     "Cost per merged change: $0.43."',
      'source    nightshift README, Scoreboard',
      'check     2 of 2 sentences are exact quotes',
      '> How many employees does Mitchell have?',
      'declined  no document mentions "employees"',
    ],
  },
];
