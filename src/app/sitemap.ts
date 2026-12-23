import type { MetadataRoute } from 'next';
import { getAllPosts, postUrl } from '@/lib/blog';
import { getNow } from '@/lib/now';
import { BOOKING_PATH } from '@/content/booking';
import { projects, projectUrl } from '@/content/work';
import { COMING_SOON } from '@/lib/comingSoon';
import { utcDay } from '@/lib/dates';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  // Only the home address is listed while the rest of the site is hidden.
  if (COMING_SOON) {
    return [{ url: SITE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 }];
  }

  const posts = getAllPosts();
  const latest = posts[0]?.date ? utcDay(posts[0].date) : new Date();
  const now = getNow();

  return [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/blog`, lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    {
      url: `${SITE_URL}/now`,
      lastModified: utcDay(now.updated),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    { url: `${SITE_URL}/work`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}${BOOKING_PATH}`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    ...projects.map((p) => ({
      url: projectUrl(p.slug),
      lastModified: utcDay(p.updated),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...posts.map((post) => ({
      url: postUrl(post.slug),
      lastModified: utcDay(post.date),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
