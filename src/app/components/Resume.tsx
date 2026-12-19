import styles from '../home.module.css';

const experience = [
  {
    years: '2021 – present',
    role: 'Senior Full-Stack Engineer',
    place: 'Current employer',
    points: [
      'Built an AI scaffolding tool, on my own initiative, that turns a Figma design into a full touchscreen kiosk project from one prompt (Figma MCP, a Claude skill, a deterministic build layer). On 10 past builds (71 pages) it averaged about 17 minutes against a two-day manual build, and every build passed automated checks. Estimated 80 to 95% less initial build time.',
      'Built an in-house QR code and landing page platform that replaced a third-party subscription and manual AWS uploads. Non-technical staff now publish in minutes instead of days, an estimated 250+ developer hours a year back.',
      'Lead developer from planning to launch on 20+ applications in 2026, and the sole on-site technical lead at live events.',
      'Took over an inherited product after its owner left: documented its release process, built a sandbox so its CRM integration can be tested safely, and put tests around the key features.',
      'Architected a central REST API platform from scratch and multi-tenant apps for 12–20 enterprise clients on separate databases, cutting hosting costs by thousands a month.',
    ],
  },
  {
    years: '2019 – present',
    role: 'Tech Lead & Co-Founder',
    place: 'Timberwright, formerly Blacsand',
    points: [
      'A software studio on retainer: web apps, iOS and Android apps, API products, and hosting for long-term clients. Led a team of up to 3 across 25+ full-cycle projects.',
      'Built a SaaS for multi-doctor practices (patient profiles, clinical notes, therapy plans) in Vue 3, TypeScript and Nuxt on PostgreSQL.',
      'Shipped a chiropractic app suite (web portal, iOS and Android) on Azure-hosted APIs, with a paid video-prescription feature.',
    ],
  },
  {
    years: '2018 – 2019',
    role: 'Web Developer',
    place: 'Vadela',
    points: ['Sole developer for a creative agency. Launched its web offering, which added about $15K a year in new revenue.'],
  },
  {
    years: '2015 – 2019',
    role: 'B.S. Computer Science',
    place: 'Indiana University Bloomington',
    points: ['Specialization in Artificial Intelligence, minor in Human-Centered Computing'],
  },
];

export default function Resume() {
  return (
    <section id="experience" className={styles.section} aria-labelledby="experience-title">
      <div className={styles.inner}>
        <div className={styles.reveal}>
          <p className={styles.kicker}><span aria-hidden="true">#</span>experience</p>
          <h2 id="experience-title" className={styles.title}>Work and education</h2>
        </div>
        <ol className={styles.jobs}>
          {experience.map((e) => (
            <li key={e.role} className={`${styles.job} ${styles.reveal} ${e.years.endsWith('present') ? styles.jobNow : ''}`}>
              <p className={styles.jobYears}>{e.years}</p>
              <div className={styles.jobMain}>
                <h3 className={styles.jobRole}>{e.role}</h3>
                <p className={styles.jobPlace}>{e.place}</p>
                <ul className={styles.jobPoints}>
                  {e.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
