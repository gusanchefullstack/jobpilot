"use client";

import { useState } from "react";
import { Sparkles, Undo2, X } from "lucide-react";

import { ProfileForm } from "@/components/profile/ProfileForm";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import type { ExtractedProfile } from "@/lib/extracted-profile-schema";
import { mergeExtractedProfile } from "@/lib/merge-extracted-profile";
import { canGenerateResume, RESUME_MINIMUM_MESSAGE } from "@/lib/resume-generation";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  initialData: ProfileFormData;
  userId: string;
  existingResumeKey: string | null;
};

type ExtractionNotice = {
  filledCount: number;
  previous: ProfileFormData;
};

const UNSAVED_CHANGES_MESSAGE = "Save your profile to include your latest changes.";

// Owns the profile form state so the Resume card's "Extract from Resume" can fill it.
// Extraction only changes local state — nothing is saved until Save Profile.
// Also tracks the last SAVED data: Generate reads the saved row, so it is blocked
// while the form has unsaved changes or the saved profile lacks name + phone.
export function ProfileEditor({ initialData, userId, existingResumeKey }: Props) {
  const [data, setData] = useState<ProfileFormData>(initialData);
  const [saved, setSaved] = useState<ProfileFormData>(initialData);
  const [notice, setNotice] = useState<ExtractionNotice | null>(null);
  // Remounts the form after extract/undo so inputs with local text (comma lists) resync
  const [formVersion, setFormVersion] = useState(0);

  const updateField: ProfileFieldUpdater = (key, value) => {
    setData((previous) => ({ ...previous, [key]: value }));
  };

  function handleExtracted(extracted: ExtractedProfile) {
    const { data: merged, filledCount } = mergeExtractedProfile(data, extracted);
    setNotice({ filledCount, previous: data });
    setData(merged);
    setFormVersion((version) => version + 1);
  }

  function undoExtraction() {
    if (!notice) return;
    setData(notice.previous);
    setNotice(null);
    setFormVersion((version) => version + 1);
  }

  const isDirty = JSON.stringify(data) !== JSON.stringify(saved);
  const generateBlockedReason = isDirty
    ? UNSAVED_CHANGES_MESSAGE
    : canGenerateResume(saved)
      ? null
      : RESUME_MINIMUM_MESSAGE;

  return (
    <>
      <ResumeUpload
        userId={userId}
        existingResumeKey={existingResumeKey}
        onExtracted={handleExtracted}
        generateBlockedReason={generateBlockedReason}
      />

      {notice && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-accent/30 bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2 text-sm text-text-primary">
            <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
            {notice.filledCount > 0
              ? `Filled ${notice.filledCount} ${notice.filledCount === 1 ? "field" : "fields"} from your resume. Review them below and click Save Profile.`
              : "We couldn't find any profile details in your resume."}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {notice.filledCount > 0 && (
              <button
                type="button"
                onClick={undoExtraction}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary"
              >
                <Undo2 aria-hidden className="size-4" />
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss"
              className="rounded-sm p-1 text-text-muted hover:text-text-primary"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <ProfileForm key={formVersion} data={data} onChange={updateField} onSaved={setSaved} />
    </>
  );
}
