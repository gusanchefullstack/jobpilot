"use client";

import { useState, useTransition } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { saveProfile } from "@/actions/profile";

import { EducationSection } from "@/components/profile/EducationSection";
import { JobPreferencesSection } from "@/components/profile/JobPreferencesSection";
import { PersonalInfoSection } from "@/components/profile/PersonalInfoSection";
import { ProfessionalInfoSection } from "@/components/profile/ProfessionalInfoSection";
import { WorkExperienceSection } from "@/components/profile/WorkExperienceSection";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  data: ProfileFormData;
  onChange: ProfileFieldUpdater;
  // Called with exactly what was saved, so the editor can track unsaved changes
  onSaved: (saved: ProfileFormData) => void;
};

type SaveResult = {
  success: boolean;
  error?: string;
};

// Renders the profile sections for state owned by ProfileEditor and sends it to the
// saveProfile() Server Action on submit. revalidatePath refreshes the banner.
export function ProfileForm({ data, onChange, onSaved }: Props) {
  const [result, setResult] = useState<SaveResult | null>(null);
  const [isSaving, startSaving] = useTransition();

  const updateField: ProfileFieldUpdater = (key, value) => {
    onChange(key, value);
    setResult(null);
  };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    const submitted = data;
    startSaving(async () => {
      const saved = await saveProfile(submitted);
      setResult(saved);
      if (saved.success) onSaved(submitted);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8"
    >
      <h2 className="text-xl font-semibold text-text-primary">Profile Information</h2>
      <p className="mt-1 text-sm text-text-secondary">
        This context is used to accurately represent you in agent interactions.
      </p>

      <div className="mt-8 flex flex-col gap-10">
        <PersonalInfoSection data={data} onChange={updateField} />
        <ProfessionalInfoSection data={data} onChange={updateField} />
        <WorkExperienceSection roles={data.work_experience} onChange={updateField} />
        <EducationSection education={data.education} onChange={updateField} />
        <JobPreferencesSection data={data} onChange={updateField} />
      </div>

      <div className="mt-10 border-t border-border pt-8">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        >
          {isSaving && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {isSaving ? "Saving…" : "Save Profile"}
        </button>
        {result?.success && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-md border border-success/30 bg-success-lightest px-3 py-2.5 text-sm text-success-foreground"
          >
            <CircleCheck aria-hidden className="size-4 shrink-0" />
            Profile saved.
          </p>
        )}
        {result && !result.success && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {result.error ?? "We couldn't save your profile. Please try again."}
          </div>
        )}
      </div>
    </form>
  );
}
