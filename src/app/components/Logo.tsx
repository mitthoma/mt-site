"use client";
import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatedBorderLink } from './AnimatedBorder';
import { COMING_SOON } from '@/lib/comingSoon';

export default function Logo() {
  const [isMounted, setIsMounted] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === '/';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // No header or nav while the site is in coming-soon mode.
  if (!isMounted || COMING_SOON) {
    return null;
  }

  // The current path, shown as a shell prompt.
  const cwd = isHome ? '~' : `~${pathname.replace(/\/$/, '')}`;

  return (
    <Fragment>
      <div className="md:hidden mc-topbar" aria-hidden="true" />
      <Link
        href="/"
        onClick={(e) => { if (isHome) { e.preventDefault(); scrollToTop(); } }}
        aria-label={isHome ? 'Back to top' : 'Home'}
        className="fixed left-[5px] z-[9999] cursor-pointer no-underline"
        style={{
          top: '5px',
          padding: '1.35rem 1rem',
          fontSize: '0.8rem',
          lineHeight: 1.5,
          letterSpacing: '0.06em',
          color: '#fff',
          whiteSpace: 'nowrap',
        }}
      >
        mitchell@localhost:<span style={{ color: '#ffd166' }}>{cwd}</span>$
      </Link>

      <nav className="hidden md:flex fixed right-4 z-[9999] gap-2" style={{ top: '1.25rem' }} aria-label="Primary">
        <AnimatedBorderLink href="/work" external={false} active={pathname.startsWith('/work')}>Work</AnimatedBorderLink>
        <AnimatedBorderLink href="/now" external={false} active={pathname.startsWith('/now')}>Now</AnimatedBorderLink>
        <AnimatedBorderLink href="https://github.com/mitthoma">GitHub</AnimatedBorderLink>
        <AnimatedBorderLink href="https://linkedin.com/in/mitchellthecoder">LinkedIn</AnimatedBorderLink>
      </nav>
    </Fragment>
  );
}
