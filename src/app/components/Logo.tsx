"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatedBorderLink } from './AnimatedBorder';
import { COMING_SOON } from '@/lib/comingSoon';

/**
 * The site header: the shell prompt on the left (it shows the current path),
 * the nav on the right. Transparent over the top of the page; once the page
 * scrolls it gets a dark glass backing and a hairline. That change is tied to
 * the scroll position in CSS (animation-timeline: scroll()), so no listener.
 */
export default function Logo() {
  const pathname = usePathname() ?? '/';
  const isHome = pathname === '/';

  // No header or nav while the site is in coming-soon mode.
  if (COMING_SOON) return null;

  const cwd = isHome ? '~' : `~${pathname.replace(/\/$/, '')}`;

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
          <AnimatedBorderLink href="/now" external={false} active={pathname.startsWith('/now')}>Now</AnimatedBorderLink>
          <AnimatedBorderLink href="https://github.com/mitthoma">GitHub</AnimatedBorderLink>
          <AnimatedBorderLink href="https://linkedin.com/in/mitchellthecoder">LinkedIn</AnimatedBorderLink>
        </nav>
      </div>
    </header>
  );
}
