"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CircleAlert, ExternalLink, LoaderCircle, RefreshCw, Search, Sparkles } from "lucide-react";

import { eyebrowTitleClassName, iconTileClassName } from "@/components/job-details/styles";
import { researchResponseSchema } from "@/lib/research-schema";
import type { CompanyResearch as Dossier } from "@/types";

const GENERIC_ERROR = "We couldn't research this company right now. Please try again in a moment.";

type Status =
  | { state: "idle" }
  | { state: "pending" }
  | { state: "error"; message: string; needsProfile: boolean };

type Props = {
  jobId: string;
  company: string;
  dossier: Dossier | null;
  /** "2 hours ago" — computed on the server with the rest of the page's dates. */
  researchedLabel: string | null;
};

const primaryButtonClassName =
  "inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-accent";
const secondaryButtonClassName =
  "inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-surface";

// Research Company → POST /api/agent/research (synchronous, ~1 minute), then
// router.refresh() re-reads the saved dossier. A failed re-run keeps the old one.
export function CompanyResearch({ jobId, company, dossier, researchedLabel }: Props) {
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
      const parsed = researchResponseSchema.safeParse(await response.json().catch(() => null));
      if (!parsed.success || !parsed.data.success) {
        setStatus({
          state: "error",
          message: parsed.success && !parsed.data.success ? parsed.data.error : GENERIC_ERROR,
          needsProfile: response.status === 422,
        });
        return;
      }
      setStatus({ state: "idle" });
      router.refresh();
    } catch {
      setStatus({ state: "error", message: GENERIC_ERROR, needsProfile: false });
    }
  }

  const ButtonIcon = pending ? LoaderCircle : dossier ? RefreshCw : Search;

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
          <div>
            <h2 id="company-research-title" className="text-lg font-semibold text-text-primary">
              Company Research
            </h2>
            {dossier && researchedLabel && (
              <p className="text-xs text-text-muted">Researched {researchedLabel}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={research}
          disabled={pending}
          className={dossier ? secondaryButtonClassName : primaryButtonClassName}
        >
          <ButtonIcon aria-hidden className={`size-4 ${pending ? "animate-spin" : ""}`} />
          {pending ? "Researching…" : dossier ? "Research again" : "Research Company"}
        </button>
      </div>

      <div aria-live="polite">
        {status.state === "error" && (
          <div className="px-6 pt-6">
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <p>
                {status.message}
                {status.needsProfile && (
                  <>
                    {" "}
                    <Link href="/profile" className="font-medium underline underline-offset-2 hover:no-underline">
                      Go to your profile
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>
        )}
        {pending && dossier && (
          <p role="status" className="flex items-center gap-2 px-6 pt-6 text-sm text-text-muted">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            Researching {company} again… this can take a minute. Your current research stays until it&apos;s done.
          </p>
        )}
      </div>

      {dossier ? <DossierView dossier={dossier} /> : <EmptyState company={company} pending={pending} />}
    </section>
  );
}

function EmptyState({ company, pending }: { company: string; pending: boolean }) {
  return (
    <div className="px-6 py-16 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
        {pending ? (
          <LoaderCircle aria-hidden className="size-5 animate-spin text-text-muted" />
        ) : (
          <Building2 aria-hidden className="size-5 text-text-muted" />
        )}
      </span>
      {pending ? (
        <p className="mt-4 text-sm text-text-muted">Researching {company}… this can take a minute.</p>
      ) : (
        <>
          <p className="mt-4 text-base font-medium text-text-primary">No research yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-muted">
            Click &ldquo;Research Company&rdquo; to let the AI browse {company}&apos;s public pages and build a dossier.
          </p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- dossier

function DossierSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className={eyebrowTitleClassName}>{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-text-primary marker:text-text-muted">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function hostLabel(url: string): string {
  try {
    const { hostname, pathname } = new URL(url);
    return `${hostname.replace(/^www\./, "")}${pathname === "/" ? "" : pathname}`;
  } catch {
    return url;
  }
}

function DossierView({ dossier }: { dossier: Dossier }) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <DossierSection title="Company overview">
        <p className="text-base leading-7 text-text-primary">{dossier.companyOverview}</p>
      </DossierSection>

      {dossier.techStack.length > 0 && (
        <DossierSection title="Tech stack">
          <ul className="flex flex-wrap gap-2">
            {dossier.techStack.map((tech) => (
              <li
                key={tech}
                className="rounded-full border border-border bg-surface-secondary px-3 py-1 text-sm font-medium text-text-dark"
              >
                {tech}
              </li>
            ))}
          </ul>
        </DossierSection>
      )}

      {dossier.culture.length > 0 && (
        <DossierSection title="Culture">
          <BulletList items={dossier.culture} />
        </DossierSection>
      )}

      <DossierSection title="Why this role">
        <p className="text-base leading-7 text-text-primary">{dossier.whyThisRole}</p>
      </DossierSection>

      {dossier.yourEdge.length > 0 && (
        <section className="rounded-xl border border-accent/30 bg-accent-muted p-4">
          <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-accent uppercase">
            <Sparkles aria-hidden className="size-4" />
            Your edge
          </h3>
          <div className="mt-2">
            <BulletList items={dossier.yourEdge} />
          </div>
        </section>
      )}

      {dossier.gapsToAddress.length > 0 && (
        <DossierSection title="Gaps to address">
          <BulletList items={dossier.gapsToAddress} />
        </DossierSection>
      )}

      {dossier.smartQuestions.length > 0 && (
        <DossierSection title="Smart questions to ask">
          <BulletList items={dossier.smartQuestions} />
        </DossierSection>
      )}

      {dossier.interviewPrep.length > 0 && (
        <DossierSection title="Interview prep">
          <BulletList items={dossier.interviewPrep} />
        </DossierSection>
      )}

      <div className="border-t border-border pt-4 text-xs text-text-muted">
        {dossier.sources.length > 0 ? (
          <>
            <span>Sources: </span>
            <ul className="inline">
              {dossier.sources.map((source, index) => (
                <li key={source} className="inline">
                  {index > 0 && <span aria-hidden> · </span>}
                  <a
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-text-secondary hover:text-accent"
                  >
                    {hostLabel(source)}
                    <ExternalLink aria-hidden className="size-3" />
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Based on the job posting and your profile — we couldn&apos;t use the company&apos;s website.</p>
        )}
      </div>
    </div>
  );
}
