"use client";

import { useState } from 'react';
import dynamic from 'next/dynamic';
import HomeBanner from "./components/HomeBanner";
import { AnimatedBorderLink, AnimatedBorderButton } from "./components/AnimatedBorder";
import { CONSULTING_PATH } from "@/content/consulting";
import { GITHUB_URL, LINKEDIN_URL } from "@/lib/site";

// Lazy load below-the-fold components
const AboutSection = dynamic(() => import("./components/AboutSection"));
const WorkSection = dynamic(() => import("./components/WorkSection"));
const ConsultingSection = dynamic(() => import("./components/ConsultingSection"));
const Resume = dynamic(() => import("./components/Resume"));
const ContactSection = dynamic(() => import("./components/ContactSection"));
const Copyright = dynamic(() => import("./components/Copyright"));
const MusicPlayer = dynamic(() => import("./components/MusicPlayer"));

export default function Home() {
  const [isMusicPlayerOpen, setIsMusicPlayerOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleMusicClick = () => {
    setIsMusicPlayerOpen(true);
    setIsMenuOpen(false);
  };

  const handleCloseMusicPlayer = () => {
    setIsMusicPlayerOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <>
      <main id="content">
        <HomeBanner />
        <AboutSection />
        <WorkSection />
        <ConsultingSection />
        <Resume />
        <ContactSection />
        <Copyright />
      </main>

      {/* Hamburger — mobile only */}
      <button
        onClick={toggleMenu}
        aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isMenuOpen}
        className={`md:hidden mc-burger ${isMenuOpen ? 'is-open' : ''}`}
      >
        <span /><span /><span />
      </button>

      {/* Overlay menu — mobile only */}
      {isMenuOpen && (
        <div className="md:hidden mc-overlay" role="dialog" aria-label="Menu">
          <p className="mc-hd">mitchell@localhost:~$ ls ./nav</p>
          <AnimatedBorderLink href="/work" external={false}>Work</AnimatedBorderLink>
          {/* On this page already, so nothing unmounts the menu: close it. */}
          <AnimatedBorderLink href={CONSULTING_PATH} external={false} onClick={() => setIsMenuOpen(false)}>Consulting</AnimatedBorderLink>
          <AnimatedBorderLink href="/now" external={false}>Now</AnimatedBorderLink>
          <AnimatedBorderLink href={GITHUB_URL}>GitHub</AnimatedBorderLink>
          <AnimatedBorderLink href={LINKEDIN_URL}>LinkedIn</AnimatedBorderLink>
          <AnimatedBorderButton onClick={handleMusicClick}>Music produced by me</AnimatedBorderButton>
        </div>
      )}

      {/* Audio Player */}
      <MusicPlayer 
        expandedFromMenu={isMusicPlayerOpen} 
        onClose={handleCloseMusicPlayer}
      />
    </>
  );
}
