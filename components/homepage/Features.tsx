import Image from "next/image";

import { FeatureItem } from "@/components/homepage/FeatureItem";
import agentLog from "@/public/images/agnet-log.png";

export function Features() {
  return (
    <section className="grid lg:grid-cols-2">
      <div className="order-2 flex items-center justify-center border-t border-border bg-background px-6 py-12 lg:order-1 lg:border-t-0 lg:border-r">
        <Image
          src={agentLog}
          alt="Agent log: initializing JobPilot agent, found 14 matching roles, filtered out 3 roles"
          sizes="(min-width: 1024px) 532px, 100vw"
          className="h-auto w-full max-w-133"
        />
      </div>

      <div className="order-1 bg-surface lg:order-2">
        <div className="pl-6 md:pl-12">
          <div className="border-l border-dashed border-border px-6 py-14 md:py-20">
            <h2 className="max-w-xl text-4xl font-semibold tracking-tight text-text-slate md:text-5xl md:leading-[1.1]">
              Apply With More Confidence, Every Time
            </h2>
          </div>
        </div>
        <FeatureItem
          title="Understand your match score"
          description="See how your profile lines up with each role before you apply. Get a clear breakdown of what fits and what’s missing."
        />
        <FeatureItem
          highlight="success"
          title="AI-Powered Job Matching"
          description="Stop guessing which jobs are worth applying to. JobPilot scores every role against your actual skills so you focus on the ones that matter."
        />
        <FeatureItem
          title="Focus on the right roles"
          description="Filter out low fit jobs and stay on the ones that actually matter. Spend less time sorting and more time applying."
        />
      </div>
    </section>
  );
}
