import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Tomorrow } from "next/font/google";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";
import Logo from "./components/Logo";
import Field from "./components/Field";


const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-inter',
  display: 'swap',
  preload: true
});

const tomorrow = Tomorrow({ 
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: '--font-tomorrow',
  display: 'swap',
  preload: true
});

// Prompt, terminals, labels, dates and figures. JetBrains Mono (OFL, license
// beside the files), self-hosted: Google serves this family's files at
// addresses next/font/google sometimes cannot parse, which failed builds.
// Not preloaded: nothing above the fold waits on it but small labels.
const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
  fallback: ['ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
});

// The name in the hero only. Space Grotesk Medium (OFL, license beside the
// file), self-hosted like the mono for the same reason. Preloaded: it is the
// largest text above the fold.
const nameFont = localFont({
  src: [
    { path: "./fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: '--font-name',
  display: 'swap',
  preload: true,
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
});

const SITE_URL = "https://mitchell-codes.com";
const TITLE = "Mitchell Thomas — Senior Full-Stack & AI Engineer";
const DESCRIPTION =
  "Senior full-stack and AI engineer in Nashville. I run coding agents on real projects, review what they produce and publish the numbers. Node and TypeScript first.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · Mitchell Thomas",
  },
  description: DESCRIPTION,
  applicationName: "Mitchell Thomas",
  authors: [{ name: "Mitchell Thomas", url: SITE_URL }],
  creator: "Mitchell Thomas",
  keywords: [
    "Mitchell Thomas",
    "senior full-stack engineer",
    "AI engineer",
    "post-quantum cryptography",
    "agentic systems",
    "LLM integration",
    "Node.js",
    "React",
    "Next.js",
    "Vue",
    "Nuxt",
    "TypeScript",
    "PostgreSQL",
    "Nashville",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: SITE_URL,
    siteName: "Mitchell Thomas",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
    firstName: "Mitchell",
    lastName: "Thomas",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [
      { url: '/images/favicon.ico' },
      { url: '/images/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/images/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#050506',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${tomorrow.variable} ${mono.variable} ${nameFont.variable}`}>
      <head>
        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-J15MBE2V1V"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-J15MBE2V1V');
          `}
        </Script>
      </head>
      <body className={inter.className}>
        <script
          type="application/ld+json"
          // Person schema so search engines attach the right entity to the domain.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Mitchell Thomas",
              url: SITE_URL,
              jobTitle: "Senior Full-Stack & AI Engineer",
              description: DESCRIPTION,
              address: { "@type": "PostalAddress", addressLocality: "Nashville", addressRegion: "TN", addressCountry: "US" },
              alumniOf: { "@type": "CollegeOrUniversity", name: "Indiana University Bloomington" },
              sameAs: [
                "https://github.com/mitthoma",
                "https://linkedin.com/in/mitchellthecoder",
                "https://mitchellthecoder.medium.com",
              ],
              knowsAbout: [
                "Agentic systems",
                "LLM integration",
                "Node.js",
                "React",
                "Next.js",
                "Vue",
                "Nuxt",
                "TypeScript",
                "PostgreSQL",
                "AWS",
              ],
            }),
          }}
        />
        <a href="#content" className="skip-link">Skip to content</a>
        <Field />
        <SmoothScroll />
        <Logo />
        {/* AudioPlayer is mounted by the home page (src/app/page.tsx), which owns its
            open/close state for the mobile menu. Mounting it here too produced two
            <audio> elements and duplicate controls in the tab order (issue #12). */}
        {children}
      </body>
    </html>
  );
}
