/**
 * The home page's Consulting section: the packages, and the case for hiring
 * me. Prices and wording live here and nowhere else. The claims in `reasons`
 * come from the resume; a figure that is an estimate says so.
 */

/** Where to send people: the section on the home page. */
export const CONSULTING_PATH = '/#consulting';

export interface ConsultingPackage {
  name: string;
  /** "Free", "$2,500", "From $5,000". US dollars. */
  price: string;
  /** what the price covers: a length, a period, how it is quoted */
  terms: string;
  /** what the client gets, in two or three short sentences */
  gets: string;
}

export interface ConsultingReason {
  title: string;
  text: string;
  /** a page on this site that backs the claim up */
  link?: { label: string; href: string };
}

export const consultingPackages: ConsultingPackage[] = [
  {
    name: 'Intro call',
    price: 'Free',
    terms: '30 minutes',
    gets: 'Tell me how your business runs and where the time goes. I tell you whether AI is worth a closer look.',
  },
  {
    name: 'AI audit',
    price: '$2,500',
    terms: 'fixed, about two weeks',
    gets: 'I go through how the work actually gets done. You get a written plan: what to automate, what to leave alone, and what each piece costs to run.',
  },
  {
    name: 'Build',
    price: 'From $5,000',
    terms: 'per project, quoted up front',
    gets: 'I build one piece of the plan inside the tools you already use. It is tested, a person checks its work, and your team knows how to run it.',
  },
  {
    name: 'Ongoing help',
    price: '$1,500',
    terms: 'a month, up to 8 hours',
    gets: 'I keep what we built working, look at new tools before you pay for them, and answer questions. Cancel any month.',
  },
];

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
