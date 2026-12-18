import type { Project } from './types';

/**
 * One day old. The figures are from the repo's own scoring run on a stated
 * date; the current ones are in the README.
 */
export const grounded: Project = {
  slug: 'grounded',
  name: 'Grounded',
  summary:
    'Ask a question about my public projects. The answer is made only of exact quotes from their own docs, each shown in the passage it came from. If the docs do not say, it declines.',
  accent: '#b8f2c9',
  repo: 'https://github.com/mitthoma/grounded',
  live: 'https://grounded.mitchell-codes.com',
  updated: '2026-12-17',
  why: [
    'Most question-answering demos show the answers that came out well. The interesting part is the other ones: the confident answer to something the documents never covered, and the citation that points at a passage which does not say what the answer says.',
    'This one is built around those two failures. An answer is a few sentences lifted word for word from the documents, and each is shown inside the passage it came from, so checking it takes a glance. A question the documents cannot answer gets a refusal that names the word nothing mentions.',
    'It is scored on two sets of questions. One I tuned it on. One I wrote afterwards and never tuned on, and may not. The second set scores worse, and both are published.',
  ],
  how: [
    'A script fetches nine documents, the READMEs and notes of my public repos, and cuts them into passages that never cross a heading. Each passage is an exact slice of the original, so a quote can always be traced back.',
    'A question is searched two ways at once in Postgres: by its words, and by meaning with pgvector. The two lists are merged, and a second small model re-reads the top ten and reorders them.',
    'Before answering, it checks whether it should. Too many words that no document contains, or nothing close enough, and it declines and says why.',
    'The answer is at most three sentences, copied whole from the top passages, and streamed to the page one at a time with their sources.',
    'A separate step then checks every sentence against the passage it cites. A sentence that is not there word for word is flagged.',
    'Every morning a scheduled job fetches the documents again and scores both question sets against the live database. A score under its floor opens an issue.',
  ],
  figures: [
    { value: '97%', label: 'right passage first', note: '36 of 37 answerable questions in the set I tuned on. With words alone and no models it is 78%.' },
    { value: '88%', label: 'on questions never tuned on', note: '15 of 17 answerable questions in the held-out set. This is the more honest number.' },
    { value: '6 of 8', label: 'unanswerable questions declined', note: 'In the held-out set. The other two got an answer that was quoted correctly and beside the point.' },
    { value: '0', label: 'sentences not found in their source', note: 'Across both sets. It can only quote, so this is the design holding, not a model behaving.' },
  ],
  figuresFrom:
    'From the scoring run of December 17, 2026: 72 questions against 98 passages from 9 documents, on Postgres 16 with pgvector and both models. The deployed site searches by words only for now, so it is closer to the 78%.',
  lessons: [
    {
      happened:
        'The first rule for declining looked at how close the best passage was. It declined 3 of 10 questions it should have. Questions about things I never wrote down still landed near something.',
      changed:
        'It now also counts the share of the question\'s words that appear in no document at all. That got all 10 in the tuned set, and 6 of 8 in the set it was not tuned on.',
    },
    {
      happened: 'Four answers quoted a passage that was about the right subject and did not contain the answer. The right passage was in the top five and not first.',
      changed: 'A second model now re-reads the top ten against the question and reorders them. Right passage first went from 89% to 97%.',
    },
    {
      happened: 'Every change that raised the score had been tried against the same questions the score came from.',
      changed:
        'A second set of 25 questions is written once and never tuned on. The repo\'s rules forbid editing it or lowering its floors, for me and for the overnight agent.',
    },
  ],
  log: [
    { date: '2026-12-17', title: 'First version: answers made only of quotes, each shown in its source', href: 'https://github.com/mitthoma/grounded/pull/1' },
    { date: '2026-12-17', title: 'The overnight agent can work on this repo', href: 'https://github.com/mitthoma/grounded/pull/10' },
    { date: '2026-12-17', title: 'The documents are fetched and scored again every morning', href: 'https://github.com/mitthoma/grounded/pull/11' },
  ],
  next: 'The two models running where the site is deployed. After that, a language model writing the answer in its own words, held to the same check.',
  run: {
    code: 'git clone https://github.com/mitthoma/grounded\ncd grounded\nnpm ci\nnpm run ingest   # fetches the documents, downloads two small models once\nnpm run eval     # scores it\nnpm run dev\n# needs Node 22.18 or newer. No database server and no key.',
    note: 'It runs on a laptop with nothing installed but Node: the database runs inside the process, and the two models are small open ones that run locally.',
  },
};
