import type { Post } from '@/lib/blog';

export const samplePosts: Post[] = [
  {
    slug: 'newest',
    title: 'Agents & <Evals>',
    description: 'What "worked" and what didn\'t.',
    date: '2026-11-02',
    tags: ['agents', 'r&d'],
    draft: false,
    readingMinutes: 4,
    content: '## Hi\n\nBody.',
  },
  {
    slug: 'older',
    title: 'Older post',
    description: '',
    date: '2026-10-24',
    tags: [],
    draft: false,
    readingMinutes: 1,
    content: 'Body.',
  },
];
