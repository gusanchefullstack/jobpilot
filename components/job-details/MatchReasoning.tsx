import { Sparkles } from "lucide-react";

import { detailCardClassName, eyebrowTitleClassName, iconTileClassName } from "@/components/job-details/styles";

type Props = {
  reason: string | null;
  scored: boolean;
};

export function MatchReasoning({ reason, scored }: Props) {
  return (
    <section aria-labelledby="match-reasoning-title" className={detailCardClassName}>
      <div className="flex items-center gap-3">
        <span className={`${iconTileClassName} bg-success-lightest text-success`}>
          <Sparkles aria-hidden className="size-4" />
        </span>
        <h2 id="match-reasoning-title" className={eyebrowTitleClassName}>
          AI Match Reasoning
        </h2>
      </div>
      {scored && reason ? (
        <p className="mt-4 text-base leading-7 text-text-primary">{reason}</p>
      ) : (
        <p className="mt-4 text-sm text-text-muted">
          We couldn&apos;t score this job against your profile. Run the search again to re-score it.
        </p>
      )}
    </section>
  );
}
