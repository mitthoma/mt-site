import type { Universe } from './types';
import { pqTracker } from './pqTracker';
import { nightshift } from './nightshift';

export const universes: Universe[] = [pqTracker, nightshift];

export function getUniverse(slug: string): Universe | undefined {
  return universes.find((u) => u.slug === slug);
}

export const SITE_URL = 'https://mitchell-codes.com';
export const universeUrl = (slug: string) => `${SITE_URL}/work/${slug}`;
