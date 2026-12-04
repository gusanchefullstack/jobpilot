import { Plus } from "lucide-react";

import { FormSection } from "@/components/profile/FormSection";
import { WorkExperienceItem } from "@/components/profile/WorkExperienceItem";
import { MAX_WORK_EXPERIENCE } from "@/lib/profile-options";
import type { ProfileFieldUpdater, WorkExperience } from "@/types";

type Props = {
  roles: WorkExperience[];
  onChange: ProfileFieldUpdater;
};

const EMPTY_ROLE: WorkExperience = {
  company: "",
  title: "",
  startDate: "",
  endDate: null,
  isCurrent: false,
  responsibilities: "",
};

export function WorkExperienceSection({ roles, onChange }: Props) {
  const canAdd = roles.length < MAX_WORK_EXPERIENCE;

  function updateRole(index: number, role: WorkExperience) {
    onChange(
      "work_experience",
      roles.map((existing, i) => (i === index ? role : existing)),
    );
  }

  function removeRole(index: number) {
    onChange(
      "work_experience",
      roles.filter((_, i) => i !== index),
    );
  }

  return (
    <FormSection
      title="Work Experience"
      action={
        canAdd && (
          <button
            type="button"
            onClick={() => onChange("work_experience", [...roles, EMPTY_ROLE])}
            className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-accent hover:text-accent-dark"
          >
            <Plus aria-hidden className="size-4" />
            Add role
          </button>
        )
      }
    >
      {roles.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-muted px-6 py-8 text-center text-sm text-text-muted">
          No roles added yet. Add up to {MAX_WORK_EXPERIENCE} recent roles.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {roles.map((role, index) => (
            <WorkExperienceItem
              // Roles have no stable id and are only appended/removed — index is fine here
              key={index}
              role={role}
              index={index}
              onChange={(next) => updateRole(index, next)}
              onRemove={() => removeRole(index)}
            />
          ))}
        </div>
      )}
      {!canAdd && (
        <p className="mt-3 text-xs text-text-muted">
          Maximum of {MAX_WORK_EXPERIENCE} roles reached.
        </p>
      )}
    </FormSection>
  );
}
