import type { Project } from './types';

/**
 * The map figures move every week. These are from one dated refresh; the
 * live ones are on the site itself.
 */
export const dataCenters: Project = {
  slug: 'datacentersnearme',
  name: 'Data Centers Near Me',
  summary:
    'Type a U.S. address and see every mapped data center around it. Then compare counties that have data centers with counties that do not, on sixteen measures from federal sources.',
  accent: '#a4ebff',
  repo: 'https://github.com/mitthoma/datacentersnearme',
  live: 'https://datacentersnearme.mitchell-codes.com',
  updated: '2026-12-13',
  why: [
    'Data centers are going up faster than anyone can check what is said about them. One side says jobs and tax base. The other says power bills and water. Both mostly argue from one town.',
    'This puts the public record on one page. A map of every data center OpenStreetMap knows about, and for the counties around them: income, housing, jobs, electricity prices, outages, drought and air quality, over ten years or more. Every figure comes from a federal agency or a federally funded program, and the site names the source and the years next to it.',
    'It does not show cause. Data centers are built where land, power and fiber already are, so those places were different before anything was built. The comparison matches counties by size for that reason, and it still only shows what changed where, not why.',
  ],
  how: [
    'The list of data centers comes from OpenStreetMap, the same source the Department of Energy\'s open atlas is built from. A script reads buildings, whole campuses and sites under construction, and does not count a campus twice.',
    'One script per federal source writes one file: Census, the Bureau of Labor Statistics, the Bureau of Economic Analysis, the Federal Housing Finance Agency, the Energy Information Administration, the EPA and the U.S. Drought Monitor.',
    'A scheduled job refreshes the list every Monday and every source once a month. A file that comes back smaller than the last one is refused and the old one stays.',
    'The page compares counties with data centers against counties of similar size without them, and lets you put any county next to any others.',
  ],
  figures: [
    { value: '1,837', label: 'data centers mapped and running', note: 'Buildings and campuses in OpenStreetMap. About a hundred more are marked as being built.' },
    { value: '16', label: 'measures per county', note: 'People and income, housing, jobs and the economy, power, and water and air.' },
    { value: '7', label: 'sources', note: 'All federal agencies or federally funded. None is estimated or filled in: where a source has no figure, the site says no data.' },
    { value: '0', label: 'water-use measures', note: 'On purpose. The last federal count by county is for 2015. Drought is shown instead, and labeled as that.' },
  ],
  figuresFrom: 'The count of data centers is from the refresh of December 13, 2026. Today\'s is on the live site.',
  lessons: [
    {
      happened:
        'The first household electricity prices were off for states like Illinois and Maine, where one company sells the power and another delivers it. Adding up revenue the simple way gets those prices wrong.',
      changed:
        'The script follows the Energy Information Administration\'s own two-part method. State prices were checked against its published table: 465 of 468 state-years agree to within a twentieth of a cent.',
    },
    {
      happened:
        'The data sat unchanged for a week. The jobs that fetch it only ran when someone started them, and they attached their results to the run instead of saving them.',
      changed: 'A scheduled job now refreshes the data and commits what changed. Same figures as last time means no commit.',
    },
    {
      happened:
        'The check that fetches the list of data centers failed twice with nothing wrong in the code. Every public OpenStreetMap query server was busy at once.',
      changed: 'The script tries each server in three rounds, a minute apart, and writes nothing if none gives a usable answer.',
    },
    {
      happened: 'One county showed up as "Do?a Ana County". The Census Bureau\'s API returned the name with a broken character for some years.',
      changed: 'The script keeps the newest clean spelling of each name.',
    },
  ],
  log: [
    { date: '2026-12-06', title: 'First version: data, map and address search', href: 'https://github.com/mitthoma/datacentersnearme/pull/1' },
    { date: '2026-12-06', title: 'County measures, comparisons you can save, and a heat map', href: 'https://github.com/mitthoma/datacentersnearme/pull/3' },
    { date: '2026-12-06', title: 'Jobs, pay, house prices, output, air and outages, with a sources section', href: 'https://github.com/mitthoma/datacentersnearme/pull/5' },
    { date: '2026-12-06', title: 'A simpler page built around questions', href: 'https://github.com/mitthoma/datacentersnearme/pull/6' },
    { date: '2026-12-13', title: 'The data refreshes on a schedule', href: 'https://github.com/mitthoma/datacentersnearme/pull/7' },
  ],
  next: 'Build dates. Fewer than one in a hundred mapped sites carries one, so there is no "since it was built" view yet.',
  run: {
    code: 'git clone https://github.com/mitthoma/datacentersnearme\ncd datacentersnearme\nnpm ci\nnpm run dev\n# needs Node 22.18 or newer. The data files are in the repo.',
    note: 'It runs with no keys, because the data is committed. The README lists the script behind every figure and what each one leaves out.',
  },
};
