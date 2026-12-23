/**
 * The home page's Consulting section: the packages, and the case for hiring
 * me. Prices and wording live here and nowhere else. The claims in `reasons`
 * come from the resume; a figure that is an estimate says so.
 */

/** Where to send people: the section on the home page. */
export const CONSULTING_PATH = '/#consulting';

/**
 * Where the "Book your free AI audit" button goes: the booking page that puts
 * the call on my calendar. While this is null the button goes to the contact
 * form instead.
 */
export const BOOKING_URL: string | null = null;

export interface ConsultingPackage {
  name: string;
  /** "$2,500", "From $5,000". US dollars. */
  price: string;
  /** what the price covers: a length, a group size, a period */
  terms: string;
  /** line items: what the client gets */
  includes: string[];
}

export interface ConsultingReason {
  title: string;
  text: string;
  /** a page on this site that backs the claim up */
  link?: { label: string; href: string };
}

/** The free call. It is the way in to everything below it. */
export const freeAudit = {
  name: 'Free AI audit',
  terms: '30 minutes, on video',
  gets: 'We go through how your business runs and pick the one job most worth handing to AI. You leave with a rough cost, or a straight no if it isn\'t worth doing.',
};

export const consultingPackages: ConsultingPackage[] = [
  {
    name: 'AI roadmap',
    price: '$2,500',
    terms: 'fixed, about two weeks',
    includes: [
      'Interviews with the people who do the work',
      'Every job ranked: automate, wait or leave alone',
      'Cost and expected savings for each one',
      'Which tools to buy and which to skip',
      'Fee comes off a build started within 90 days',
    ],
  },
  {
    name: 'Team training',
    price: '$2,500',
    terms: 'half day, up to 15 people',
    includes: [
      'Claude or ChatGPT set up for your team',
      'Practice on your own work, not a demo',
      'Clear rules on what never goes into a chatbot',
      'A written guide to keep',
    ],
  },
  {
    name: 'Build',
    price: 'From $5,000',
    terms: 'one job, about four weeks',
    includes: [
      'Runs inside the tools you already use',
      'Tested on your real data',
      'Your people approve anything that matters',
      'Team walkthrough and written handoff',
      '30 days of fixes included',
    ],
  },
  {
    name: 'Monthly support',
    price: '$1,500',
    terms: 'a month, up to 8 hours',
    includes: [
      'Monitoring and fixes',
      'Small improvements every month',
      'New tools checked before you pay for them',
      'Cancel any month',
    ],
  },
];

/** The terms that apply to every paid package. */
export const consultingTerms =
  'You get a fixed quote in writing before work starts, and you own what I build. AI tools and subscriptions are billed to you directly by whoever makes them.';

export const consultingReasons: ConsultingReason[] = [
  {
    title: 'I build it too',
    text: '8 years of shipping software, 25+ projects from start to launch, and a computer science degree with an AI specialization. My advice has to survive me building it.',
  },
  {
    title: 'Businesses keep me around',
    text: 'I have clients on retainer, and they come to me regularly for advice on their tech.',
  },
  {
    title: 'Time saved',
    text: 'An AI tool I built sets up a new app from its design in about 17 minutes, averaged over 10 past builds. By hand it took two days. An in-house platform I built saves an estimated 250+ developer hours a year.',
  },
  {
    title: 'I use it on my own work',
    text: 'AI agents write code for my own products. They propose changes, and nothing they write ships until I approve it. My overnight runner logs each run in public, with what it cost.',
    link: { label: 'See how that works', href: '/work/nightshift' },
  },
];
