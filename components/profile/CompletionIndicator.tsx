import { CircleAlert } from "lucide-react";

import { CompletionRing } from "@/components/profile/CompletionRing";
import type { ProfileCompletion } from "@/lib/profile-completion";

type Props = {
  completion: ProfileCompletion;
};

// "Profile needs attention" banner. Reflects the saved profile, hidden once complete.
export function CompletionIndicator({ completion }: Props) {
  if (completion.percent >= 100) return null;

  return (
    <section className="flex flex-col-reverse gap-6 rounded-2xl border border-error/30 bg-surface p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-8">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <CircleAlert aria-hidden className="size-5 text-error" />
          Profile needs attention
        </h2>
        <p className="mt-2 max-w-md text-sm text-text-secondary">
          Complete the missing fields to improve your chance of getting tailored matches and
          generating quality resumes.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Missing fields">
          {completion.missing.map((field) => (
            <li
              key={field}
              className="rounded-sm bg-error/10 px-2 py-0.5 text-xs font-medium tracking-wide text-error uppercase"
            >
              {field}
            </li>
          ))}
        </ul>
      </div>
      <CompletionRing percent={completion.percent} />
    </section>
  );
}
