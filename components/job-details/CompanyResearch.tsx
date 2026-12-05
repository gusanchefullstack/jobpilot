"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CircleAlert, LoaderCircle, Search } from "lucide-react";

import { iconTileClassName } from "@/components/job-details/styles";

const UNAVAILABLE_MESSAGE = "Company research isn't available yet.";
const GENERIC_ERROR = "We couldn't research this company right now. Please try again in a moment.";

type Status = { state: "idle" } | { state: "pending" } | { state: "error"; message: string };

type Props = {
  jobId: string;
  company: string;
};

// Feature 12: empty state + the Research Company action. The route and the
// dossier view arrive in Feature 13 — until then the request 404s and the card
// says research isn't available yet.
export function CompanyResearch({ jobId, company }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const pending = status.state === "pending";

  async function research() {
    setStatus({ state: "pending" });
    try {
      const response = await fetch("/api/agent/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      if (!response.ok) {
        const unavailable = response.status === 404 || response.status === 503;
        setStatus({ state: "error", message: unavailable ? UNAVAILABLE_MESSAGE : GENERIC_ERROR });
        return;
      }
      setStatus({ state: "idle" });
      router.refresh();
    } catch {
      setStatus({ state: "error", message: GENERIC_ERROR });
    }
  }

  return (
    <section
      aria-labelledby="company-research-title"
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
        <div className="flex items-center gap-3">
          <span className={`${iconTileClassName} bg-accent-muted text-accent`}>
            <Building2 aria-hidden className="size-4" />
          </span>
          <h2 id="company-research-title" className="text-lg font-semibold text-text-primary">
            Company Research
          </h2>
        </div>
        <button
          type="button"
          onClick={research}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-accent"
        >
          {pending ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <Search aria-hidden className="size-4" />
          )}
          {pending ? "Researching…" : "Research Company"}
        </button>
      </div>

      <div className="px-6 py-16 text-center" aria-live="polite">
        {status.state === "error" && (
          <div
            role="alert"
            className="mx-auto mb-8 flex max-w-md items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-left text-sm text-error"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {status.message}
          </div>
        )}
        <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
          <Building2 aria-hidden className="size-5 text-text-muted" />
        </span>
        {pending ? (
          <p className="mt-4 text-sm text-text-muted">Researching {company}… this can take a minute.</p>
        ) : (
          <>
            <p className="mt-4 text-base font-medium text-text-primary">No research yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-text-muted">
              Click &ldquo;Research Company&rdquo; to let the AI browse {company}&apos;s public pages and build a
              dossier.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
