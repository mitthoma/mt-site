/**
 * Showcase projects ("missions") for the Selected Work section and /work/<slug>.
 *
 * Only real, public, running systems get `status: 'operational'` and a `href`.
 * Everything else renders as launch-pending — no fake links, no fake numbers.
 */

export type MissionStatus = 'operational' | 'in-flight' | 'pending';

export interface Mission {
  /** MISSION_001 … */
  mission: string;
  codename: string;
  /** one-line role of the system */
  role: string;
  tech: string;
  /** build window or ship year, shown in the card corner */
  window: string;
  status: MissionStatus;
  /** set when /work/<slug> exists (a mission brief may be published before the system is operational) */
  href?: string;
  /** lines typed into the card's mini terminal */
  terminal: string[];
}

export const missions: Mission[] = [
  {
    mission: 'MISSION_001',
    codename: 'POST-QUANTUM TRACKER',
    role: 'A daily public scan of well-known websites: which ones accept a post-quantum key exchange, by name, with every result committed to git.',
    tech: 'TYPESCRIPT / NODE 24 / NEXT.JS / GITHUB ACTIONS',
    window: '2026',
    status: 'operational',
    href: '/work/pq-tracker',
    terminal: [
      '$ node scanner/scan.ts --host www.chase.com github.com',
      'pq          www.chase.com  X25519MLKEM768',
      'classical   github.com  refused: handshake failure',
      '$ node scanner/scan.ts',
      '436 of 492 accept · 56 do not · 0 unreachable',
      'wrote latest.json, history.json, changes.json',
    ],
  },
  {
    mission: 'MISSION_002',
    codename: 'NIGHTSHIFT',
    role: 'Runs one coding agent per issue against a real repo. Pull requests only, a person merges, and every run is logged in public with what it cost.',
    tech: 'TYPESCRIPT / GITHUB ACTIONS / CLAUDE CODE / OIDC',
    window: '2026',
    status: 'operational',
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
];

export const operationalMissions = missions.filter((m) => m.status === 'operational');
