import styles from '../home.module.css';
import Globe from './Globe';

const stack = [
  { group: 'Languages and frameworks', items: 'TypeScript, Node.js, Express, React, Next.js, Vue, Nuxt, Python' },
  { group: 'Data', items: 'PostgreSQL, MySQL, MongoDB, Redis, Prisma, TypeORM' },
  { group: 'AI and infrastructure', items: 'Coding agents, LLM APIs, GitHub Actions, AWS, Docker, CI/CD' },
];

const writing = [
  { title: 'IPFS: The Web3 Data Storage Revolution', date: 'Oct 2022', url: 'https://becominghuman.ai/ipfs-the-web3-data-storage-revolution-e3ba0b18ce17' },
  { title: 'The Groundbreaking Bridge Between Real World Data And Smart Contracts', date: 'Oct 2021', url: 'https://becominghuman.ai/the-groundbreaking-bridge-between-real-world-data-and-smart-contracts-3856aef12dd' },
  { title: 'Simple Example of Deploying a Smart Contract', date: 'Apr 2021', url: 'https://becominghuman.ai/simple-example-of-deploying-a-smart-contract-and-what-that-means-776a249b1a68' },
  { title: 'Benefits of Decentralized Cloud Storage', date: 'Apr 2021', url: 'https://becominghuman.ai/benefits-of-decentralized-cloud-storage-3d6bd3cda3bd' },
  { title: 'Deep Learning with COVID-19 X-Ray CNN', date: 'Mar 2020', url: 'https://mitchellthecoder.medium.com/deep-learning-with-covid-19-xray-convoluted-neural-network-a57a521855c9' },
  { title: 'Comparing SVM and MLP Machine Learning Models', date: 'Mar 2019', url: 'https://becominghuman.ai/comparing-svm-and-mlp-machine-learning-models-348d08efea6b' },
];

export default function AboutSection() {
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      <div className={styles.inner}>
        <div className={styles.about}>
          <div className={styles.reveal}>
            <p className={styles.kicker}><span aria-hidden="true">#</span>about</p>
            <h2 id="about-title" className={styles.title}>Not without someone checking</h2>
            <p className={styles.lede}>
              I let coding agents work on real projects, review what they did, and publish the numbers. Two questions interest me: is the code still clean a month later, and is the setup safe to leave running. So far the answer to both is the same.
            </p>
            <h3 className={`${styles.subhead} ${styles.stackHead}`}>Stack</h3>
            <dl className={styles.stack}>
              {stack.map((s) => (
                <div key={s.group}>
                  <dt>{s.group}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={`${styles.aboutGlobe} ${styles.reveal}`}>
            <Globe />
          </div>
        </div>

        <div className={`${styles.writing} ${styles.reveal}`}>
          <h3 className={styles.subhead}>Writing</h3>
          <p className={styles.writingNote}>On Medium, most of it in Becoming Human: AI Magazine.</p>
          <ul className={styles.rows}>
            {writing.map((w) => (
              <li key={w.url}>
                <a href={w.url} target="_blank" rel="noopener noreferrer">
                  {w.title}
                  <span className={styles.ext} aria-hidden="true">↗</span>
                </a>
                <time>{w.date}</time>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
