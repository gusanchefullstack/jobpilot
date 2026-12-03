import { CtaButtons } from "@/components/homepage/CtaButtons";

export function Hero() {
  return (
    <section className="bg-glow px-6 py-20 text-center md:py-24">
      <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-text-slate sm:text-5xl md:text-6xl md:leading-[1.05]">
        Job hunting is hard.
        <br />
        Your tools shouldn&rsquo;t be.
      </h1>
      <p className="mx-auto mt-6 max-w-155 text-base leading-7 text-text-secondary md:text-lg">
        Stop applying blind. JobPilot finds the jobs, researches the companies, and gives you
        everything you need to stand out.
      </p>
      <div className="mt-8">
        <CtaButtons />
      </div>
    </section>
  );
}
