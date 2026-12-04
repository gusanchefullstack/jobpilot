import { Suspense } from "react";
import { CircleAlert } from "lucide-react";

import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import { requireUser } from "@/lib/auth";
import { getProfileCompletion } from "@/lib/profile-completion";
import { emptyProfileFormData, getProfile } from "@/lib/profile-data";
import { toProfileFormData } from "@/lib/profile-form";
import type { Profile } from "@/types";

const cardClassName = "rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8";

// Reads the session (cookies), so it renders inside <Suspense> with Cache Components.
async function ProfileContent() {
  const user = await requireUser();

  let profile: Profile | null;
  try {
    profile = await getProfile(user.id);
  } catch (error) {
    console.error("[profile/page]", error);
    return (
      <div role="alert" className={`${cardClassName} flex items-start gap-3`}>
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-error" />
        <div>
          <h1 className="text-base font-semibold text-text-primary">
            We couldn&apos;t load your profile
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Please refresh the page in a moment. Your saved details are safe.
          </p>
        </div>
      </div>
    );
  }

  // First visit: no row yet — blank form with the session email
  const formData = profile
    ? { ...toProfileFormData(profile), email: user.email }
    : emptyProfileFormData(user.email);

  return (
    <>
      <CompletionIndicator completion={getProfileCompletion(formData)} />
      <ResumeUpload userId={user.id} existingResumeKey={profile?.resume_pdf_key ?? null} />
      <ProfileForm initialData={formData} />
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className={cardClassName}>
      <p className="text-sm text-text-muted">Loading your profile…</p>
    </div>
  );
}

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
