import Image from "next/image";

import dashboardDemo from "@/public/images/dashboard-demo.png";

export function DashboardPreview() {
  return (
    <section className="flex justify-center border-t border-border bg-background px-4 py-8 md:px-10 md:py-12">
      <Image
        src={dashboardDemo}
        alt="JobPilot dashboard showing job stats, recent activity and company research activity"
        sizes="(min-width: 1280px) 1180px, 100vw"
        preload
        className="h-auto w-full max-w-295"
      />
    </section>
  );
}
