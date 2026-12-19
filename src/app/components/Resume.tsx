import styles from '../home.module.css';

const experience = [
  {
    years: '2021 – present',
    role: 'Senior Full-Stack Engineer',
    place: 'Current employer',
    points: [
      'Building agent systems and agentic workflows that replace manual processes inside the company (2025 – present)',
      'Architected and built from scratch a central API application supporting multiple platforms',
      'Led a multi-tenancy redesign that separates databases for better security',
      'Reduced hosting costs by thousands monthly while improving reliability',
    ],
  },
  {
    years: '2019 – present',
    role: 'Founder & Software Engineer',
    place: 'Timberwright (timberwright.ai)',
    points: [
      'A tech team as a service: managed care, SEO/AEO and full-stack engineering for long-term retainer clients. 25+ full-cycle projects',
      'Developed a HIPAA-compliant SaaS platform with a microservice architecture',
      'Built mobile apps for chiropractic practices',
    ],
  },
  {
    years: '2018 – 2019',
    role: 'Web Developer',
    place: 'Vadela',
    points: ['Sole web developer for a creative agency', 'Increased top-line revenue by $15,000 per year'],
  },
  {
    years: '2015 – 2019',
    role: 'B.S. Computer Science',
    place: 'Indiana University Bloomington',
    points: ['Specialization in Artificial Intelligence, minor in Human Centered Computing'],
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
