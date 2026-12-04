import Image from "next/image";

import { FeatureItem } from "@/components/homepage/FeatureItem";
import jobsList from "@/public/images/jobs-lists.png";

export function HowItWorks() {
  return (
    <section className="grid lg:grid-cols-2">
      <div className="bg-surface">
        <div className="pl-6 md:pl-12">
          <div className="border-l border-dashed border-border px-6 py-14 md:py-20">
            <h2 className="max-w-md text-4xl font-semibold tracking-tight text-text-slate md:text-5xl md:leading-[1.1]">
              Manage Your Job Search With Ease
            </h2>
          </div>
        </div>
        <FeatureItem
          highlight="accent"
          title="Find jobs that actually fit"
          description="Search by title and location or paste a job link. Get matched roles you can quickly scan."
        />
        <FeatureItem
          title="Know the Company Before You Apply"
          description="Stop guessing what a company is about. JobPilot browses their site and gives you everything you need to apply with confidence."
        />
        <FeatureItem
          title="Keep track of every application"
          description="Keep a clear view of every job you’ve found, tailored. Your activity and progress all stay in one simple place."
        />
      </div>

      <div className="flex items-center justify-center border-t border-dashed border-border bg-background px-6 py-12 lg:border-t-0 lg:border-l">
        <Image
          src={jobsList}
          alt="Jobs list with company, match score, salary estimate and source for Vercel, Stripe, Linear, Notion, OpenAI and Figma"
          sizes="(min-width: 1024px) 580px, 100vw"
          className="h-auto w-full max-w-145"
        />
      </div>
    </section>
  );
}
