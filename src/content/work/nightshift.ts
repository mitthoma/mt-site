import type { Universe } from './types';

/**
 * MISSION_002 — NIGHTSHIFT
 * Status: OPERATIONAL, and young. The stats are measured but the sample is
 * three small runs. The live scoreboard is in the repo's README.
 */
export const nightshift: Universe = {
  slug: 'nightshift',
  mission: 'MISSION_002',
  codename: 'NIGHTSHIFT',
  tagline:
    'Runs one coding agent per GitHub issue against a real repo. The agent can only open a pull request, a person decides, and every run is logged in public with what it cost.',
  accent: '#ffd166',
  status: 'operational',
  repo: 'https://github.com/mitthoma/nightshift',
  demo: null,
  updated: '2026-12-05',
  boot: 'gh workflow run nightshift.yml -f issue=10',
  problem: [
    'Coding agents are good enough now that the question has moved. It is no longer whether one can write the function. It is what a codebase looks like after a month of them, and whether the setup that runs them is safe to leave alone.',
    'Most answers to that are opinions. This is an attempt to get numbers. Each run takes one issue that I wrote and labeled, hands it to an agent with a spending cap and a short list of allowed commands, and lets it do exactly one thing with the result: open a pull request.',
    'Then it writes down what happened. What the run cost, how many turns it took, which checks passed, what it added in tests, dependencies, repeated code and TODOs, and whether I merged it untouched, fixed it first or threw it away. The log is public, including the runs that go badly.',
  ],
  system: {
    caption:
      'Three jobs with separate permissions. The one that runs the agent cannot write to the repo. The one that can write never runs the agent. A person merges, or does not.',
    nodes: [
      { id: 'issue', label: 'Issue', note: 'Written and labeled by the repo owner. An issue from anyone else is refused before an agent starts.', col: 0, row: 0, span: 3 },
      { id: 'pick', label: 'Pick', note: 'Read-only. Checks the rules and the monthly spending cap, then builds the prompt.', col: 3, row: 0, span: 3 },
      { id: 'agent', label: 'Agent', note: 'Claude Code, headless, with a per-run budget and a list of allowed commands. No write token. Its work leaves as a patch.', col: 6, row: 0, span: 3 },
      { id: 'checks', label: 'Checks', note: 'Lint, test, build, typecheck. Run outside the agent, so the agent cannot report its own results.', col: 9, row: 0, span: 3 },
      { id: 'guard', label: 'Guard', note: 'Compares the patch to a list of protected paths: workflows, the rules file, the data files. A match blocks the push.', col: 6, row: 1, span: 3 },
      { id: 'publish', label: 'Publish', note: 'The only job that can write. Pushes a new branch and opens a pull request. It cannot merge.', col: 9, row: 1, span: 3 },
      { id: 'person', label: 'A person', note: 'Reads the pull request and merges it, fixes it or closes it. That decision is what the scoreboard records.', col: 9, row: 2, span: 3 },
      { id: 'ledger', label: 'Ledger', note: 'Per run: cost, turns, files, test lines, new dependencies, repeated blocks, type and lint escape hatches, TODOs.', col: 3, row: 1, span: 3 },
      { id: 'board', label: 'Scoreboard', note: 'Rebuilt every six hours from what the target repo shows in public. It is not written by hand.', col: 3, row: 2, span: 3 },
      { id: 'auth', label: 'No stored key', note: 'The agent job trades a short-lived GitHub identity token for a short-lived model token. Nothing long-lived is stored anywhere.', col: 0, row: 1, span: 3 },
    ],
    edges: [
      { from: 'issue', to: 'pick' },
      { from: 'pick', to: 'agent', label: 'prompt' },
      { from: 'auth', to: 'agent' },
      { from: 'agent', to: 'checks', label: 'patch' },
      { from: 'checks', to: 'guard' },
      { from: 'guard', to: 'publish' },
      { from: 'publish', to: 'person', label: 'pull request' },
      { from: 'agent', to: 'ledger' },
      { from: 'ledger', to: 'board' },
      { from: 'person', to: 'board', label: 'merged or not' },
    ],
  },
  flightData: [
    { label: 'Runs', value: '3', unit: 'so far', method: 'Runs recorded on December 5, 2026, all on pq-tracker and all started by hand. Three small tasks is too few to mean much.', measured: true },
    { label: 'Average cost', value: '0.36', unit: 'USD per run', method: 'Mean of the agent tool\'s own cost estimate over those three runs: $0.38, $0.41 and $0.30.', measured: true },
    { label: 'Merged untouched', value: '2', unit: 'of 3', method: 'Pull requests merged with no commit from a person. Read from the target repo by the collect job.', measured: true },
    { label: 'Merged after fixes', value: '1', unit: 'of 3', method: 'Pull requests merged after a person added a commit. Same source.', measured: true },
    { label: 'Stored API keys', value: '0', unit: '', method: 'The agent authenticates through workload identity federation. There is no key in the repo settings to leak.', measured: true },
    { label: 'Agent pushes to main', value: '0', unit: '', method: 'The agent job has no write permission. Only the publish job can push, and only to a new branch.', measured: true },
  ],
  failureModes: [
    {
      symptom: 'Agent commits were credited to a stranger on GitHub.',
      cause: 'They were signed with a name@users.noreply.github.com address. GitHub reads that as the account with that username.',
      fix: 'Commits are signed as the Actions bot, which is what actually makes them. The stranger never had access; they were only credited.',
      eval: 'A runner test pins the form of the address.',
      observed: true,
    },
    {
      symptom: 'An agent did its task correctly and the result was still broken.',
      cause: 'The issue asked for a new data file. The job that saves data only committed two other files, and agents may not edit workflows. The gap was in the task I wrote.',
      fix: 'Caught while reviewing the pull request and fixed by hand in a separate one.',
      eval: 'None yet. This is the kind of miss the ledger cannot see, which is the argument for the person.',
      observed: true,
    },
    {
      symptom: 'Three pull requests in a row conflicted on the same line.',
      cause: 'Every run had to add its test file to one script in package.json.',
      fix: 'Tests are now found by pattern, so that line stops changing.',
      eval: 'The next run touched no shared file.',
      observed: true,
    },
    {
      symptom: 'Someone opens an issue telling the agent to do something else.',
      cause: 'The target repo is public. Anyone can write an issue or a comment.',
      fix: 'A run only starts on an issue the repo owner wrote and labeled. Text from anywhere else is not an instruction.',
      eval: 'Runner tests cover an issue from another author, a missing label and a closed issue.',
      observed: false,
    },
    {
      symptom: 'The agent edits the workflow that constrains it.',
      cause: 'An agent that can change its own guardrails does not have any.',
      fix: 'Protected paths are checked against the patch in a separate job the agent cannot reach. A match blocks the push and is recorded.',
      eval: 'Runner tests cover the path matcher. No run has tripped it yet.',
      observed: false,
    },
  ],
  trace: {
    title: 'pq-tracker issue #10 · run of December 5, 2026',
    note: 'One real run, taken from its public record. Token counts and the agent\'s own wall time are not recorded, so those are blank. A person added one commit before merging.',
    steps: [
      { t: 0, step: 'pick: issue #10, written and labeled by the owner', tool: 'pick', tokens: null, usd: 0, ms: null, status: 'ok' },
      { t: 0, step: 'agent: 8 turns, 1 refused tool call', tool: 'claude code', tokens: null, usd: 0.2988, ms: null, status: 'ok' },
      { t: 0, step: 'npm run lint', tool: 'checks', tokens: null, usd: 0, ms: 2000, status: 'ok' },
      { t: 2000, step: 'npm test', tool: 'checks', tokens: null, usd: 0, ms: 2000, status: 'ok' },
      { t: 4000, step: 'npm run build', tool: 'checks', tokens: null, usd: 0, ms: 12000, status: 'ok' },
      { t: 16000, step: 'npm run typecheck', tool: 'checks', tokens: null, usd: 0, ms: 1000, status: 'ok' },
      { t: 17000, step: 'guard: 2 files, none protected', tool: 'guard', tokens: null, usd: 0, ms: null, status: 'ok' },
      { t: 17000, step: 'open pull request #12 and stop', tool: 'publish', tokens: null, usd: 0, ms: null, status: 'gate' },
    ],
  },
  buildLog: [
    { date: '2026-12-05', title: 'Runner, ledger and scoreboard written, with tests', href: 'https://github.com/mitthoma/nightshift', done: true },
    { date: '2026-12-05', title: 'Connected to the model with no stored key', note: 'GitHub identity token exchanged per run.', done: true },
    { date: '2026-12-05', title: 'First run: one issue, one pull request, $0.38', href: 'https://github.com/mitthoma/pq-tracker/pull/5', done: true },
    { date: '2026-12-05', title: 'First run merged after fixes', note: 'I added a commit before merging. The scoreboard says so.', href: 'https://github.com/mitthoma/pq-tracker/pull/12', done: true },
    { date: '2026-12-05', title: 'Commit identity fixed after agent commits were credited to a stranger', href: 'https://github.com/mitthoma/nightshift/pull/3', done: true },
    { date: '2026-12-12', title: 'A week of scheduled overnight runs instead of ones started by hand', done: false },
    { date: '2026-12-19', title: 'Move off GitHub-hosted runners to AWS', done: false },
    { date: '2027-01-05', title: 'First month of ledger numbers published, including the rejections', done: false },
  ],
  launch: {
    compose: '# .github/workflows/nightshift.yml in the repo you want worked on\njobs:\n  run:\n    uses: mitthoma/nightshift/.github/workflows/run.yml@main\n\n# then write an issue, add the "nightshift" label, and start the workflow',
    readme: 'https://github.com/mitthoma/nightshift#readme',
    tourNote: 'It is a reusable GitHub workflow. A repo opts in with one small file and a label. The README has the scoreboard and the security notes.',
  },
  media: [],
};
