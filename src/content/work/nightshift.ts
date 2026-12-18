import type { Project } from './types';

/**
 * Young, and the sample is small. The figures are copied from the public
 * scoreboard on a stated date; the live one is in the repo's README.
 */
export const nightshift: Project = {
  slug: 'nightshift',
  name: 'nightshift',
  summary:
    'Runs one coding agent per GitHub issue against a real repo. The agent can only open a pull request, a person decides, and every run is logged in public with what it cost.',
  accent: '#ffd166',
  repo: 'https://github.com/mitthoma/nightshift',
  live: null,
  updated: '2026-12-17',
  why: [
    'Coding agents are good enough now that the question has moved. It is no longer whether one can write the function. It is what a codebase looks like after a month of them, and whether the setup that runs them is safe to leave alone.',
    'Most answers to that are opinions. This is an attempt to get numbers. Each run takes one issue that I wrote and labeled, hands it to an agent with a spending cap and a short list of allowed commands, and lets it do exactly one thing with the result: open a pull request.',
    'Then it writes down what happened: what the run cost, which checks passed, what it added, and whether I merged it untouched, fixed it first or threw it away. The log is public, including the runs that go badly.',
  ],
  how: [
    'I write an issue and label it. An issue from anyone else is refused before an agent starts.',
    'A read-only job checks the rules and the monthly spending cap, then builds the prompt.',
    'The agent job runs Claude Code with a per-run budget and a list of allowed commands. It has no write access, so its work leaves as a patch.',
    'Lint, tests, build and typecheck run outside the agent, so it cannot report its own results. The patch is compared to a list of protected paths, and a match blocks it.',
    'A separate job, the only one that can write, opens a pull request. It cannot merge. I merge it, fix it or close it, and the scoreboard records which.',
  ],
  figures: [
    { value: '8', label: 'runs', note: 'All on pq-tracker. Five started by hand, three by the schedule. Too few to mean much.' },
    { value: '6 of 7', label: 'merged as-is', note: 'Of the runs that opened a pull request. The seventh was merged after I fixed it.' },
    { value: '1', label: 'stopped without a change', note: 'The issue contradicted itself. The agent said so and changed nothing, for $0.34.' },
    { value: '$0.43', label: 'per merged change', note: '$2.99 across all eight, divided by the seven that landed. The run that opened nothing is charged to the ones that did.' },
  ],
  figuresFrom: 'From the public scoreboard on December 17, 2026. The current one is in the README.',
  lessons: [
    {
      happened:
        'Agent commits were credited to a stranger on GitHub. They were signed with a name@users.noreply.github.com address, which GitHub reads as the account with that username.',
      changed:
        'Commits are signed as the Actions bot, which is what actually makes them. The stranger never had access; they were only credited. A test pins the form of the address.',
    },
    {
      happened:
        'An agent did its task correctly and the result was still broken. The issue asked for a new data file, the job that saves data only committed two other files, and agents may not edit workflows. The gap was in the task I wrote.',
      changed:
        'Caught while reviewing the pull request and fixed by hand. The ledger cannot see this kind of miss, which is the argument for the person.',
    },
    {
      happened: 'Three pull requests in a row conflicted on the same line. Every run had to add its test file to one script in package.json.',
      changed: 'Tests are now found by pattern, so that line stops changing. The next run touched no shared file.',
    },
  ],
  log: [
    { date: '2026-12-05', title: 'Runner, ledger and scoreboard written, with tests', href: 'https://github.com/mitthoma/nightshift' },
    { date: '2026-12-05', title: 'Connected to the model with no stored key' },
    { date: '2026-12-05', title: 'First run: one issue, one pull request, $0.38', href: 'https://github.com/mitthoma/pq-tracker/pull/5' },
    { date: '2026-12-05', title: 'Commit identity fixed after agent commits were credited to a stranger', href: 'https://github.com/mitthoma/nightshift/pull/3' },
    { date: '2026-12-06', title: 'First run started by the schedule instead of by hand', href: 'https://github.com/mitthoma/pq-tracker/pull/21' },
    { date: '2026-12-17', title: 'The scoreboard says what a merged change costs', href: 'https://github.com/mitthoma/nightshift/pull/8' },
  ],
  next: 'A first month of ledger numbers, published with the rejections included.',
  run: {
    code: '# .github/workflows/nightshift.yml in the repo you want worked on\njobs:\n  run:\n    uses: mitthoma/nightshift/.github/workflows/run.yml@main\n\n# then write an issue, add the "nightshift" label, and start the workflow',
    note: 'It is a reusable GitHub workflow. A repo opts in with one small file and a label. The README has the scoreboard and the security notes.',
  },
};
