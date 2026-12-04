"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import posthog from "posthog-js";

export function CtaButtons() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
      <Link
        href="/login"
        onClick={() => posthog.capture("marketing_cta_clicked", { destination: "login" })}
        className="inline-flex h-12 items-center gap-2 rounded-md bg-text-slate px-6 text-base font-medium text-accent-foreground shadow-sm transition-colors hover:bg-overlay-dark"
      >
        Get Started
        <Play aria-hidden className="size-3 fill-current" />
      </Link>
      <Link
        href="/find-jobs"
        onClick={() => posthog.capture("marketing_cta_clicked", { destination: "find_jobs" })}
        className="inline-flex h-12 items-center rounded-md border border-border bg-surface px-6 text-base font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-secondary"
      >
        Find Your First Match
      </Link>
    </div>
  );
}
