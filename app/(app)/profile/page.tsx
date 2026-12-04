import { Suspense } from "react";

import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import { requireUser } from "@/lib/auth";
import { mockProfile } from "@/lib/mock-profile";
import { getProfileCompletion } from "@/lib/profile-completion";
import { toProfileFormData } from "@/lib/profile-form";

// Reads the session (cookies), so it renders inside <Suspense> with Cache Components.
async function ProfileContent() {
  const user = await requireUser();
  // Feature 05: mock data. Feature 06 replaces this with the user's profiles row.
  const profile = { ...mockProfile, id: user.id, email: user.email };
  const formData = toProfileFormData(profile);

  return (
    <>
      <CompletionIndicator completion={getProfileCompletion(formData)} />
      <ResumeUpload />
      <ProfileForm initialData={formData} />
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8">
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
