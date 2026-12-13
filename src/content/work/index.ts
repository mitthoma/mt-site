import type { Project } from './types';
import { pqTracker } from './pqTracker';
import { nightshift } from './nightshift';
import { dataCenters } from './dataCenters';

export const projects: Project[] = [pqTracker, nightshift, dataCenters];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export const SITE_URL = 'https://mitchell-codes.com';
export const projectUrl = (slug: string) => `${SITE_URL}/work/${slug}`;
