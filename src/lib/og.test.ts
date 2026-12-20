import { describe, expect, it } from 'vitest';
import { SITE_IMAGE, sectionMetadata } from './og';

describe('sectionMetadata', () => {
  const meta = sectionMetadata({ path: '/now', title: 'Now', shareTitle: 'Now · Mitchell Thomas', description: 'What I am doing.' });

  it('sets the title, description and canonical path', () => {
    expect(meta.title).toBe('Now');
    expect(meta.description).toBe('What I am doing.');
    expect(meta.alternates).toEqual({ canonical: '/now' });
  });

  it('gives both share cards the share title and the site image', () => {
    expect(meta.openGraph).toEqual({
      type: 'website',
      url: 'https://mitchell-codes.com/now',
      title: 'Now · Mitchell Thomas',
      description: 'What I am doing.',
      images: [SITE_IMAGE],
    });
    expect(meta.twitter).toEqual({
      card: 'summary_large_image',
      title: 'Now · Mitchell Thomas',
      description: 'What I am doing.',
      images: [SITE_IMAGE],
    });
  });
});
