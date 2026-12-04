import { BottomCta } from "@/components/homepage/BottomCta";
import { DashboardPreview } from "@/components/homepage/DashboardPreview";
import { Features } from "@/components/homepage/Features";
import { Hero } from "@/components/homepage/Hero";
import { HowItWorks } from "@/components/homepage/HowItWorks";
import { SectionDivider } from "@/components/homepage/SectionDivider";
import { Testimonial } from "@/components/homepage/Testimonial";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <Navbar />
      <main className="mx-auto w-full max-w-360 flex-1 px-0 lg:px-20">
        <div className="border-x border-border">
          <div aria-hidden className="h-10 md:h-14" />
          <div className="border-t border-border">
            <Hero />
          </div>
          <DashboardPreview />
          <SectionDivider hatched={false} />
          <HowItWorks />
          <SectionDivider />
          <Features />
          <SectionDivider />
          <Testimonial />
          <SectionDivider />
          <BottomCta />
          <SectionDivider />
          <Footer />
        </div>
      </main>
    </div>
  );
}
