"use client";

import { useState } from "react";
import { CircleAlert, LoaderCircle, Search, Sparkles } from "lucide-react";

import { inputClassName } from "@/components/profile/FormField";

// Feature 09 simulates the search; Feature 10 replaces simulateSearch() with
// POST /api/agent/find and takes the banner copy from the response.
const SIMULATED_DELAY_MS = 1200;
const MOCK_SUCCESS_MESSAGE = "Found 8 jobs and saved 4 strong matches.";

type Status =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

async function simulateSearch(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
  return MOCK_SUCCESS_MESSAGE;
}

const labelClassName = "mb-1.5 block text-xs font-medium tracking-wide text-text-dark uppercase";

export function SearchControls() {
  const [jobTitle, setJobTitle] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const pending = status.kind === "pending";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    if (!jobTitle.trim()) {
      setStatus({ kind: "error", message: "Enter a job title to search." });
      return;
    }

    setStatus({ kind: "pending" });
    try {
      const message = await simulateSearch();
      setStatus({ kind: "success", message });
    } catch {
      setStatus({
        kind: "error",
        message: "We couldn't search for jobs right now. Please try again in a moment.",
      });
    }
  }

  return (
    <section
      aria-label="Search for jobs"
      className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <label htmlFor="job-title" className={labelClassName}>
            Job title
          </label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
            />
            <input
              id="job-title"
              type="text"
              value={jobTitle}
              onChange={(event) => {
                setJobTitle(event.target.value);
                if (status.kind === "error") setStatus({ kind: "idle" });
              }}
              placeholder="Frontend Engineer"
              autoComplete="off"
              maxLength={100}
              disabled={pending}
              aria-invalid={status.kind === "error" && !jobTitle.trim()}
              className={`${inputClassName} h-10 pl-9`}
            />
          </div>
        </div>

        <div className="flex-1">
          <label htmlFor="job-location" className={labelClassName}>
            Location
          </label>
          <input
            id="job-location"
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Remote, New York..."
            autoComplete="off"
            maxLength={100}
            disabled={pending}
            className={`${inputClassName} h-10`}
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-accent"
        >
          {pending ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <Search aria-hidden className="size-4" />
          )}
          {pending ? "Finding jobs…" : "Find Jobs"}
        </button>
      </form>

      <div aria-live="polite">
        {status.kind === "success" && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-md border border-success/30 bg-success-lightest px-3 py-2.5 text-sm text-success-foreground"
          >
            <Sparkles aria-hidden className="size-4 shrink-0" />
            {status.message}
          </p>
        )}
      </div>
      {status.kind === "error" && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {status.message}
        </p>
      )}
    </section>
  );
}
