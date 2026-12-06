import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";

import { requireUser } from "@/lib/auth";
import { getProfileCompletion } from "@/lib/profile-completion";
import { emptyProfileFormData, getProfile } from "@/lib/profile-data";
import { toProfileFormData } from "@/lib/profile-form";

// Incomplete-profile banner — real data from the saved profile (same completion
// rules as the Profile page). Reads the session, so the page renders it in <Suspense>.
// Hidden once the profile is complete, and when the profile can't be read
// (the dashboard shouldn't fail over a banner).
export async function ProfileBanner() {
  const user = await requireUser();

  let percent: number;
  try {
    const profile = await getProfile(user.id);
    const formData = profile
      ? { ...toProfileFormData(profile), email: user.email }
      : emptyProfileFormData(user.email);
    percent = getProfileCompletion(formData).percent;
  } catch (error) {
    console.error("[dashboard/ProfileBanner]", error);
    return null;
  }

  if (percent >= 100) return null;

  return (
    <section
      aria-labelledby="profile-banner-title"
      className="flex flex-col gap-4 rounded-2xl border border-error/30 bg-surface p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 id="profile-banner-title" className="flex items-center gap-2 text-base font-semibold text-text-primary">
          <CircleAlert aria-hidden className="size-5 text-error" />
          Your profile is {percent}% complete
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Finish it so job matches and company research use your full background.
        </p>
      </div>
      <Link
        href="/profile"
        className="inline-flex shrink-0 items-center gap-2 self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark sm:self-auto"
      >
        Complete your profile
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
