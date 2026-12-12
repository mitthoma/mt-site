import type { Project } from './types';

/**
 * The figures move daily. These are from one dated scan; the live ones are on
 * the site itself.
 */
export const pqTracker: Project = {
  slug: 'pq-tracker',
  name: 'Post-Quantum Tracker',
  summary:
    'A daily public scan of well-known websites: which ones accept a post-quantum key exchange, by name, with every result committed to git.',
  accent: '#c9beff',
  repo: 'https://github.com/mitthoma/pq-tracker',
  live: 'https://pq.mitchell-codes.com',
  updated: '2026-12-12',
  why: [
    'On December 2, 2026 the NSA told the people who run national security systems to move to post-quantum cryptography immediately. The advice to everyone else has been the same for years: start. The public numbers on who has are aggregates, a share of traffic or a share of the top million sites. They do not tell you whether your bank has done it.',
    'So this checks, by name. Once a day it offers each site a key exchange that only works if the server supports the post-quantum method. The answer is yes or no, and it goes into git where anyone can see when it changed.',
    'It is narrow on purpose. One web address per organization, the front door only, and that door is often run by a delivery network. A yes does not make an organization safe and a no does not mean it is exposed today.',
  ],
  how: [
    'The list is one JSON file. Every address was fetched before it went in and kept only if it lands on that organization.',
    'A scheduled GitHub Actions job makes one ordinary TLS handshake per site, then three that each offer exactly one hybrid ML-KEM method. A handshake that completes can only have used that method.',
    'The job commits the results to the repo: the latest scan, one summary per day, and a log of every site that switched. It writes nothing if more than a quarter of the sites cannot be reached.',
    'The site is built from those files. No database and no tracking.',
  ],
  figures: [
    { value: '492', label: 'sites scanned each day', note: 'Includes all 50 U.S. state governments.' },
    { value: '438', label: 'accept post-quantum', note: 'Completed a TLS 1.3 handshake that offered only a hybrid ML-KEM method.' },
    { value: '53', label: 'do not', note: '24 of them are still on TLS 1.2, which cannot carry these methods at all.' },
    { value: '2', label: 'switched since December 5', note: 'The npm registry and Wikipedia. Tennessee went back and forth, so it is not counted.' },
  ],
  figuresFrom: 'From the scan of December 12, 2026, run on GitHub-hosted runners. One site could not be reached. Today\'s numbers are on the live site.',
  lessons: [
    {
      happened:
        'Every site looked like a yes when the scanner ran from a cloud development machine. That machine reached the internet through a proxy that completed the TLS handshake itself, so the scanner was measuring the proxy.',
      changed:
        'Results are only taken from the scheduled job and from a direct connection. The first twelve holdouts were confirmed from a second network before any were named.',
    },
    {
      happened:
        'A bank on the candidate list redirected to a different bank after an acquisition. The old address still answered, so a scan alone would have recorded a result under the wrong name.',
      changed: 'Every address is fetched before it goes in. Of 342 candidates checked on December 5, 2026, five were dropped.',
    },
    {
      happened:
        'The home page said the NSA acted because of AI findings. The advisory does not say that. Two documents published the same day had been folded into one sentence.',
      changed:
        'Each is described separately, and every outside claim carries a footnote. A test fails if a page cites a source it does not list.',
    },
    {
      happened:
        'The log of which sites switched would have been thrown away every day. The scan job committed two named files, the log was a third, and the agent that added it is not allowed to edit workflows.',
      changed: 'Caught in review before the first scheduled run. The job now commits all three files.',
    },
  ],
  log: [
    { date: '2026-12-05', title: 'Scanner, daily job and site live with 155 sites', href: 'https://pq.mitchell-codes.com' },
    { date: '2026-12-05', title: 'The scan records when a site switches', href: 'https://github.com/mitthoma/pq-tracker/pull/7' },
    { date: '2026-12-05', title: 'List grown to 492 sites, with all 50 state governments', href: 'https://github.com/mitthoma/pq-tracker/pull/13' },
    { date: '2026-12-05', title: 'Check your own domain from the site', href: 'https://github.com/mitthoma/pq-tracker/pull/14' },
    { date: '2026-12-06', title: 'The daily history records why each site said no', href: 'https://github.com/mitthoma/pq-tracker/pull/21' },
  ],
  next: 'A second place to scan from. One vantage point is the biggest caveat on every result.',
  run: {
    code: 'git clone https://github.com/mitthoma/pq-tracker\ncd pq-tracker\nnode scanner/scan.ts --host yourdomain.com\n# needs Node 22.20+ or 24.5+. No install step.',
    note: 'Do not take the site\'s word for it. The scanner uses Node built-ins only, and this runs it against any address you like.',
  },
};
