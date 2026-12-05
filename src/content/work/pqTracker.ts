import type { Universe } from './types';

/**
 * MISSION_001 — POST-QUANTUM TRACKER
 * Status: OPERATIONAL. Every stat below is measured, and says when and how.
 * The numbers move daily; the live ones are on the site itself.
 */
export const pqTracker: Universe = {
  slug: 'pq-tracker',
  mission: 'MISSION_001',
  codename: 'POST-QUANTUM TRACKER',
  tagline:
    'A daily public scan of well-known websites: which ones accept a post-quantum key exchange, by name, with every result committed to git.',
  accent: '#c9beff',
  status: 'operational',
  repo: 'https://github.com/mitthoma/pq-tracker',
  demo: 'https://pq.mitchell-codes.com',
  updated: '2026-12-05',
  boot: 'node scanner/scan.ts --host github.com',
  problem: [
    'On December 2, 2026 the NSA told the people who run national security systems to move to post-quantum cryptography immediately. The advice to everyone else has been the same for years: start. The public numbers on who has are aggregates, a share of traffic or a share of the top million sites. They do not tell you whether your bank has done it.',
    'So this checks, by name. Once a day it opens a connection to the public website of each organization on the list and offers a key exchange that only works if the server supports the post-quantum method. The answer is yes or no, and it goes into git where anyone can see when it changed.',
    'It is narrow on purpose. One web address per organization, the front door only, and that door is often run by a delivery network. A yes does not make an organization safe and a no does not mean it is exposed today. It means the move has or has not started at the one place anyone can check from outside.',
  ],
  system: {
    caption:
      'A list of addresses, a scheduled job, and a static site. The scanner makes up to four TLS handshakes per host and never sends a web request. Results are files in the repo, so the history of every answer is public.',
    nodes: [
      { id: 'list', label: 'Site list', note: 'One JSON file. Every address is fetched before it is added and kept only if it lands on that organization.', col: 0, row: 0, span: 3 },
      { id: 'job', label: 'Daily scan job', note: 'GitHub Actions, 09:23 UTC. Refuses to write anything if more than a quarter of hosts cannot be reached.', col: 3, row: 0, span: 3 },
      { id: 'probe', label: 'Probe', note: 'One ordinary handshake, then three that each offer exactly one hybrid ML-KEM method. A completed handshake can only have used that method.', col: 6, row: 0, span: 3 },
      { id: 'data', label: 'Results in git', note: 'Latest scan, one summary per day, and a log of every site that switched.', col: 9, row: 0, span: 3 },
      { id: 'site', label: 'Site', note: 'Next.js, built from those files. No database and no tracking.', col: 6, row: 1, span: 3 },
      { id: 'explain', label: 'Explainer', note: 'Five steps without the math, with separate answers for people who use the internet, run a business or write software.', col: 9, row: 1, span: 3 },
      { id: 'sources', label: 'Sources', note: 'Every claim about the outside world has a footnote. A test fails if a page cites a source it does not list.', col: 3, row: 2, span: 3 },
      { id: 'agent', label: 'nightshift', note: 'Parts of the scanner are written by a coding agent from issues I write. It can only open pull requests.', col: 0, row: 2, span: 3 },
    ],
    edges: [
      { from: 'list', to: 'job' },
      { from: 'job', to: 'probe', label: 'each host' },
      { from: 'probe', to: 'data', label: 'commit' },
      { from: 'data', to: 'site', label: 'build' },
      { from: 'site', to: 'explain' },
      { from: 'sources', to: 'site' },
      { from: 'agent', to: 'job', label: 'pull requests' },
    ],
  },
  flightData: [
    { label: 'Sites scanned', value: '492', unit: 'per day', method: 'Hosts in data/sites.json on December 5, 2026, including all 50 U.S. state governments.', measured: true },
    { label: 'Accept post-quantum', value: '436', unit: 'of 492', method: 'Hosts that completed a TLS 1.3 handshake offering only a hybrid ML-KEM method. Scan of December 5, 2026, from GitHub-hosted runners.', measured: true },
    { label: 'Did not', value: '56', unit: 'of 492', method: 'Hosts that completed an ordinary handshake and none of the three hybrid ones. Same scan.', measured: true },
    { label: 'Still on TLS 1.2', value: '26', unit: 'of the 56', method: 'Holdouts whose best protocol was TLS 1.2, which cannot carry the hybrid methods at all. Same scan.', measured: true },
    { label: 'Sources cited', value: '15', unit: 'documents', method: 'Entries in src/lib/sources.ts on December 5, 2026. Standards, orders and agency statements, each opened and read.', measured: true },
    { label: 'Scanner dependencies', value: '0', unit: 'packages', method: 'The scanner uses Node built-ins only. Clone the repo and run it; there is no install step.', measured: true },
  ],
  failureModes: [
    {
      symptom: 'Every site looked like a yes when the scanner ran from a cloud development machine.',
      cause: 'That machine reached the internet through a proxy that completed the TLS handshake itself. The scanner was measuring the proxy.',
      fix: 'Results are only taken from the scheduled job and from a direct connection. Nothing run through a proxy is published.',
      eval: 'The first twelve holdouts were confirmed from GitHub-hosted runners and from a home connection before any were named.',
      observed: true,
    },
    {
      symptom: 'A bank on the candidate list turned out to redirect to a different bank.',
      cause: 'An acquisition. The old address still answered, so a scan alone would have recorded a result under the wrong name.',
      fix: 'Every address is fetched before it goes in and kept only if it lands on that organization.',
      eval: '342 candidates were checked this way on December 5, 2026. Five were dropped.',
      observed: true,
    },
    {
      symptom: 'The home page said the NSA acted because of AI findings. The advisory does not say that.',
      cause: 'Two documents published the same day had been folded into one sentence.',
      fix: 'Each is now described separately, and every outside claim on the site carries a footnote to a source that was read.',
      eval: 'A test fails if a page cites a source it does not list, or lists one it does not cite.',
      observed: true,
    },
    {
      symptom: 'The log of which sites switched would have been thrown away every day.',
      cause: 'The scan job committed two named files. The new log was a third, and the agent that added it is not allowed to edit workflows.',
      fix: 'Caught in review before the first scheduled run. The job now commits all three files.',
      eval: 'Checked against the next scan commit.',
      observed: true,
    },
    {
      symptom: 'A server that says no and a server that is down look the same.',
      cause: 'Both end in a failed handshake.',
      fix: 'One ordinary handshake comes first. If that fails, the result is "could not connect", which is never counted as a no.',
      eval: 'Tests run against local TLS servers and cover a refusal, a reset and a timeout separately.',
      observed: false,
    },
  ],
  trace: {
    title: 'github.com · one host, four handshakes',
    note: 'What the scanner does for a single host, with the result from the December 5, 2026 scan. Nothing here uses a model, and per-attempt timings are not recorded, so those columns are blank.',
    steps: [
      { t: 0, step: 'ordinary handshake: X25519, P-256, P-384', tool: 'tls', tokens: null, usd: null, ms: null, status: 'ok' },
      { t: 0, step: 'offer X25519MLKEM768 only', tool: 'tls 1.3', tokens: null, usd: null, ms: null, status: 'fail' },
      { t: 0, step: 'offer SecP256r1MLKEM768 only', tool: 'tls 1.3', tokens: null, usd: null, ms: null, status: 'fail' },
      { t: 0, step: 'offer SecP384r1MLKEM1024 only', tool: 'tls 1.3', tokens: null, usd: null, ms: null, status: 'fail' },
      { t: 0, step: 'record: classical only, refused with a handshake failure', tool: 'scan', tokens: null, usd: null, ms: null, status: 'ok' },
    ],
  },
  buildLog: [
    { date: '2026-12-05', title: 'Scanner, daily job and site live at pq.mitchell-codes.com with 155 sites', href: 'https://pq.mitchell-codes.com', done: true },
    { date: '2026-12-05', title: 'First twelve holdouts confirmed from a second network', done: true },
    { date: '2026-12-05', title: 'Explainer page, and a footnote for every outside fact', href: 'https://pq.mitchell-codes.com/explained', done: true },
    { date: '2026-12-05', title: 'Change log: the scan now records when a site switches', note: 'Written by an agent, reviewed and merged by me.', href: 'https://github.com/mitthoma/pq-tracker/pull/7', done: true },
    { date: '2026-12-05', title: 'List grown to 492 sites, with all 50 state governments', href: 'https://github.com/mitthoma/pq-tracker/pull/13', done: true },
    { date: '2026-12-06', title: 'Check your own domain from the site', note: 'The address guard is merged. The endpoint and the form are next.', done: false },
    { date: '2026-12-12', title: 'A second place to scan from', note: 'One vantage point is the biggest caveat on every result.', done: false },
  ],
  launch: {
    compose: 'git clone https://github.com/mitthoma/pq-tracker\ncd pq-tracker\nnode scanner/scan.ts --host yourdomain.com\n# needs Node 22.20+ or 24.5+. No install step.',
    readme: 'https://github.com/mitthoma/pq-tracker#readme',
    tourNote: 'Do not take the site\'s word for it. The scanner is a few small files with no dependencies, and this runs it against any address you like.',
  },
  media: [],
};
