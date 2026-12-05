// import { CloudArrowUpIcon, LockClosedIcon, ServerIcon } from '@heroicons/react/20/solid'
import Image from 'next/image'
import { Fragment } from 'react'
import Satellite from './Satellite'
import { AnimatedBorderDiv } from './AnimatedBorder'

export default function AboutSection() {
  return (
    <Fragment>
        <div className="relative isolate overflow-hidden bg-[black] px-6 pb-24 sm:py-32 lg:overflow-visible lg:px-0 ">
            <div className="mt-24"></div>
            <div className="absolute inset-0 -z-10 overflow-hidden">
                {/* <svg
                aria-hidden="true"
                className="absolute left-[max(50%,25rem)] top-0 h-[64rem] w-[128rem] -translate-x-1/2 stroke-gray-200 [mask-image:radial-gradient(64rem_64rem_at_top,white,transparent)]"
                >
                <defs>
                    <pattern
                    x="50%"
                    y={-1}
                    id="e813992c-7d03-4cc4-a2bd-151760b470a0"
                    width={200}
                    height={200}
                    patternUnits="userSpaceOnUse"
                    >
                    <path d="M100 200V.5M.5 .5H200" fill="none" />
                    </pattern>
                </defs>
                <svg x="50%" y={-1} className="overflow-visible fill-gray-50">
                    <path
                    d="M-100.5 0h201v201h-201Z M699.5 0h201v201h-201Z M499.5 400h201v201h-201Z M-300.5 600h201v201h-201Z"
                    strokeWidth={0}
                    />
                </svg>
                <rect fill="url(#e813992c-7d03-4cc4-a2bd-151760b470a0)" width="100%" height="100%" strokeWidth={0} />
                </svg> */}
            </div>
            <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-2 lg:mx-0 lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-y-10">
                <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:mx-auto lg:grid lg:w-full lg:max-w-7xl lg:grid-cols-2 lg:gap-x-8 lg:px-8 satellite-mobile">
                <div className="lg:pr-4">
                    <div className="lg:max-w-lg">
                    <p className="text-sm md:text-base font-semibold leading-7 text-white" style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.3)', paddingBottom: '0.5rem', display: 'inline-block' }}>Senior Full-Stack &amp; AI Engineer</p>
                    <h2 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-white sm:text-4xl">Not without someone checking</h2>
                    <p className="mt-6 text-base md:text-xl leading-6 md:leading-8 text-gray-300">
                        I let coding agents work on real projects, review what they did, and publish the numbers. Two questions interest me: is the code still clean a month later, and is the setup safe to leave running. So far the answer to both is the same. Node and TypeScript first, React/Next and Vue/Nuxt on the front end, PostgreSQL and MySQL underneath, AWS to run it.
                    </p>
                    </div>
                </div>
                </div>
                {/* adjust lg:top-[x] value here to adjust where the below container freeze point is on scroll  */}
                <div className="mx-auto md:mx-0 md:p-4 md:-ml-12 md:p-12 lg:sticky lg:top-80 lg:col-start-2 lg:row-span-2 lg:row-start-1 overflow-visible md:mt-24 md:mb-48">
                {/* <Image
                    width="100"
                    height="100"
                    alt=""
                    src="https://tailwindui.com/img/component-images/dark-project-app-screenshot.png"
                    className="w-[48rem] max-w-none rounded-xl bg-gray-900 shadow-xl ring-1 ring-gray-400/10 sm:w-[57rem]"
                /> */}
                <div className="proxz-nav proxz-nav__system">
                  <Satellite />
                </div>
                </div>
                <div className="lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:mx-auto lg:grid lg:w-full lg:max-w-7xl lg:grid-cols-2 lg:gap-x-8 lg:px-8">
                <div className="lg:pr-4">
                    <div className="max-w-xl text-base leading-7 text-gray-300 lg:max-w-lg">
                    
                    {/* Tech Stack */}
                    <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white" style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.3)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Tech Stack</h2>
                    <div className="space-y-4 mb-12">
                        <div>
                            <h3 className="font-semibold text-white mb-2">Languages & Frameworks</h3>
                            <div className="flex flex-wrap gap-2">
                                {['TypeScript', 'Node.js', 'JavaScript', 'Express', 'React', 'Next.js', 'Vue', 'Nuxt', 'PostgreSQL', 'MySQL', 'Python', 'Prisma', 'TypeORM', 'MongoDB', 'Redis'].map((tech) => (
                                    <span key={tech} className="mc-chip">
                                        {tech}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div>
                            <h3 className="font-semibold text-white mb-2">AI, Infra &amp; DevOps</h3>
                            <div className="flex flex-wrap gap-2">
                                {['Coding Agents', 'LLM APIs', 'GitHub Actions', 'AWS', 'Docker', 'CI/CD', 'TLS', 'Multi-tenant Architecture', 'Git'].map((tech) => (
                                    <span key={tech} className="mc-chip">
                                        {tech}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Publications */}
                    <h2 className="text-2xl font-bold tracking-tight text-white" style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.3)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Publications</h2>
                    <div className="space-y-3">
                        {[
                            { title: 'Comparing SVM and MLP Machine Learning Models', date: '3/20/2019', url: 'https://becominghuman.ai/comparing-svm-and-mlp-machine-learning-models-348d08efea6b' },
                            { title: 'Deep Learning with COVID-19 X-Ray CNN', date: '3/20/2020', url: 'https://mitchellthecoder.medium.com/deep-learning-with-covid-19-xray-convoluted-neural-network-a57a521855c9' },
                            { title: 'Benefits of Decentralized Cloud Storage', date: '4/6/2021', url: 'https://becominghuman.ai/benefits-of-decentralized-cloud-storage-3d6bd3cda3bd' },
                            { title: 'Simple Example of Deploying a Smart Contract', date: '4/23/2021', url: 'https://becominghuman.ai/simple-example-of-deploying-a-smart-contract-and-what-that-means-776a249b1a68' },
                            { title: 'The Groundbreaking Bridge Between Real World Data And Smart Contracts', date: '10/13/2021', url: 'https://becominghuman.ai/the-groundbreaking-bridge-between-real-world-data-and-smart-contracts-3856aef12dd' },
                            { title: 'IPFS: The Web3 Data Storage Revolution', date: '10/25/2022', url: 'https://becominghuman.ai/ipfs-the-web3-data-storage-revolution-e3ba0b18ce17' }
                        ].map((pub, index) => (
                            <a 
                                key={index} 
                                href={pub.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ textDecoration: 'none', display: 'block' }}
                            >
                                <AnimatedBorderDiv>
                                    <div className="p-3">
                                        <h3 className="font-semibold text-white text-sm">{pub.title}</h3>
                                        <p className="text-xs text-gray-400 mt-1">{pub.date} • Becoming Human: AI Magazine</p>
                                    </div>
                                </AnimatedBorderDiv>
                            </a>
                        ))}
                    </div>
                    </div>
                </div>
                </div>
            </div>
        </div>

    </Fragment>
   
  )
}
