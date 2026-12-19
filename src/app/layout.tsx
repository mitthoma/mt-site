import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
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

// Display face: the name, headings, nav and buttons. Space Grotesk Medium
// (OFL, license beside the file), self-hosted like the mono for the same
// reason. One file declared for 400-700, so text styled bold still renders
// in Medium instead of a faked bold. Preloaded: the name and nav use it.
const displayFont = localFont({
  src: [
    { path: "./fonts/space-grotesk-latin-500-normal.woff2", weight: "400 700", style: "normal" },
  ],
  variable: '--font-display',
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
  // The cube from the hero with its top cell lit. /favicon.ico (src/app) is
  // linked by Next on its own; the SVG is what current browsers pick for the
  // tab. Sources and how each size was made: design/favicon/README.md.
  icons: {
    icon: [
      { url: '/images/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/images/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/images/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/images/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/images/site.webmanifest',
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
    <html lang="en" className={`${inter.variable} ${mono.variable} ${displayFont.variable}`}>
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
