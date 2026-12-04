import { FormField, inputClassName } from "@/components/profile/FormField";
import { FormSection } from "@/components/profile/FormSection";
import { SelectInput } from "@/components/profile/SelectInput";
import { TagInput } from "@/components/profile/TagInput";
import { EXPERIENCE_LEVEL_OPTIONS } from "@/lib/profile-options";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  data: ProfileFormData;
  onChange: ProfileFieldUpdater;
};

export function ProfessionalInfoSection({ data, onChange }: Props) {
  return (
    <FormSection title="Professional Info">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Current/Recent Job Title" htmlFor="current_title" className="md:col-span-2">
          <input
            id="current_title"
            type="text"
            placeholder="E.g. Frontend Engineer"
            value={data.current_title ?? ""}
            onChange={(event) =>
              onChange("current_title", event.target.value.trim() ? event.target.value : null)
            }
            className={inputClassName}
          />
        </FormField>
        <FormField label="Experience Level" htmlFor="experience_level">
          <SelectInput
            id="experience_level"
            options={EXPERIENCE_LEVEL_OPTIONS}
            value={data.experience_level}
            onChange={(value) => onChange("experience_level", value)}
          />
        </FormField>
        <FormField label="Years of Experience" htmlFor="years_experience">
          <input
            id="years_experience"
            type="number"
            inputMode="numeric"
            min={0}
            max={60}
            placeholder="0"
            value={data.years_experience ?? ""}
            onChange={(event) =>
              onChange(
                "years_experience",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            className={inputClassName}
          />
        </FormField>
        <FormField label="Skills" htmlFor="skills" className="md:col-span-2">
          <TagInput
            id="skills"
            tags={data.skills}
            placeholder="Add a skill"
            onChange={(tags) => onChange("skills", tags)}
          />
        </FormField>
        <FormField label="Industries Worked In (Optional)" htmlFor="industries" className="md:col-span-2">
          <TagInput
            id="industries"
            tags={data.industries}
            placeholder="E.g. FinTech, Healthcare"
            onChange={(tags) => onChange("industries", tags)}
          />
        </FormField>
      </div>
    </FormSection>
  );
}
