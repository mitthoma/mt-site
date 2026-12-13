"use client";

import Cube from './Cube'
import { AnimatedBorderLink } from './AnimatedBorder'

export default function HomeBanner() {
  return (
    <div className="relative isolate overflow-hidden bg-[#131314]" style={{ minHeight: '78vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div className="mx-auto w-full max-w-[75rem] px-4 lg:px-6 pb-16 pt-28 lg:flex lg:items-center lg:justify-between lg:py-32">
        <div className="max-w-2xl flex-shrink-0 lg:max-w-xl">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Mitchell Thomas
          </h1>
          <p className="mt-4 text-lg md:text-2xl leading-7 md:leading-9 text-gray-200">
            Senior Full-Stack &amp; AI Engineer — agentic systems, LLM integration, regulated industries.
          </p>
          <p className="mt-3 text-base md:text-lg leading-6 md:leading-8 text-gray-400">
            8 years shipping full-stack products. Now building agent systems that replace real business processes.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <AnimatedBorderLink href="#work" external={false} variant="solid" className="mc-lg">See the work</AnimatedBorderLink>
            <AnimatedBorderLink href="https://github.com/mitthoma" variant="quiet" className="mc-lg">GitHub</AnimatedBorderLink>
            <AnimatedBorderLink href="https://linkedin.com/in/mitchellthecoder" variant="quiet" className="mc-lg">LinkedIn</AnimatedBorderLink>
          </div>
        </div>
        <div className="mx-auto mt-16 flex justify-center max-w-2xl lg:mx-0 lg:mt-0 lg:max-w-none lg:flex-none">
          <Cube />
        </div>
      </div>
    </div>
  )
}
