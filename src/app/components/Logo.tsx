"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatedBorderLink } from './AnimatedBorder';
import { CONSULTING_PATH } from '@/content/consulting';
import { COMING_SOON } from '@/lib/comingSoon';
import { GITHUB_URL, LINKEDIN_URL } from '@/lib/site';

/**
 * The site header: the shell prompt on the left (it shows the current path),
 * the nav on the right. Transparent over the top of the page; once the page
 * scrolls it gets a dark glass backing and a hairline. That change is tied to
 * the scroll position in CSS (animation-timeline: scroll()), so no listener.
 */
export default function Logo() {
  const pathname = usePathname() ?? '/';
  const isHome = pathname === '/';

  // The 404 page is prerendered once at build time, so its HTML carries the
  // path it was built under, not the address the browser asked for. Hydrating
  // with a different path was a hydration error on every 404. So the first
  // render reuses whatever path the server wrote, and the real one follows.
  const [serverCwd] = useState(() =>
    typeof document === 'undefined' ? null : document.querySelector('.site-prompt-cwd')?.textContent ?? null
  );
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  // No header or nav while the site is in coming-soon mode.
  if (COMING_SOON) return null;

  const realCwd = isHome ? '~' : `~${pathname.replace(/\/$/, '')}`;
  const cwd = !hydrated && serverCwd !== null ? serverCwd : realCwd;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          href="/"
          onClick={(e) => {
            if (isHome) {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          aria-label={isHome ? 'Back to top' : 'Home'}
          className="site-prompt"
        >
          <span className="site-prompt-user">mitchell@localhost</span>:<span className="site-prompt-cwd">{cwd}</span>$
          <i className="site-caret" aria-hidden="true" />
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <AnimatedBorderLink href="/work" external={false} active={pathname.startsWith('/work')}>Work</AnimatedBorderLink>
          <AnimatedBorderLink href={CONSULTING_PATH} external={false}>Consulting</AnimatedBorderLink>
          <AnimatedBorderLink href="/now" external={false} active={pathname.startsWith('/now')}>Now</AnimatedBorderLink>
          <AnimatedBorderLink href={GITHUB_URL}>GitHub</AnimatedBorderLink>
          <AnimatedBorderLink href={LINKEDIN_URL}>LinkedIn</AnimatedBorderLink>
        </nav>
      </div>
    </header>
  );
}
