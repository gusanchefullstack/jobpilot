"use client";

import { useState } from "react";

import { EducationSection } from "@/components/profile/EducationSection";
import { JobPreferencesSection } from "@/components/profile/JobPreferencesSection";
import { PersonalInfoSection } from "@/components/profile/PersonalInfoSection";
import { ProfessionalInfoSection } from "@/components/profile/ProfessionalInfoSection";
import { WorkExperienceSection } from "@/components/profile/WorkExperienceSection";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  initialData: ProfileFormData;
};

// Holds the whole profile as one controlled object. Feature 06 sends `data`
// to the saveProfile() Server Action on submit.
export function ProfileForm({ initialData }: Props) {
  const [data, setData] = useState<ProfileFormData>(initialData);

  const updateField: ProfileFieldUpdater = (key, value) => {
    setData((previous) => ({ ...previous, [key]: value }));
  };

  return (
    <form
      onSubmit={(event) => {
        // No save logic until Feature 06
        event.preventDefault();
      }}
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
          className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Save Profile
        </button>
      </div>
    </form>
  );
}
