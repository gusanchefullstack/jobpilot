import { CtaButtons } from "@/components/homepage/CtaButtons";

export function BottomCta() {
  return (
    <section className="bg-glow px-6 py-20 text-center md:py-24">
      <h2 className="mx-auto max-w-210 text-4xl font-semibold tracking-[-0.04em] text-text-slate sm:text-5xl md:text-6xl md:leading-[1.05]">
        Your next job search can feel a lot less overwhelming
      </h2>
      <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-text-dark md:text-lg">
        Set up your profile, upload your resume, and start finding matches in minutes.
      </p>
      <div className="mt-8">
        <CtaButtons />
      </div>
    </section>
  );
}
