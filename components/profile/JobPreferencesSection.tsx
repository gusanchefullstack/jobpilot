import { CommaListInput } from "@/components/profile/CommaListInput";
import { FormField, inputClassName } from "@/components/profile/FormField";
import { FormSection } from "@/components/profile/FormSection";
import { SelectInput } from "@/components/profile/SelectInput";
import { COVER_LETTER_TONE_OPTIONS, REMOTE_PREFERENCE_OPTIONS } from "@/lib/profile-options";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  data: ProfileFormData;
  onChange: ProfileFieldUpdater;
};

export function JobPreferencesSection({ data, onChange }: Props) {
  return (
    <FormSection title="Job Preferences">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Job Titles Seeking" htmlFor="job_titles_seeking" className="md:col-span-2">
          <CommaListInput
            id="job_titles_seeking"
            values={data.job_titles_seeking}
            placeholder="E.g. Frontend Engineer, React Developer"
            onChange={(values) => onChange("job_titles_seeking", values)}
          />
        </FormField>
        <FormField label="Remote Preference" htmlFor="remote_preference">
          <SelectInput
            id="remote_preference"
            options={REMOTE_PREFERENCE_OPTIONS}
            value={data.remote_preference}
            onChange={(value) => onChange("remote_preference", value)}
          />
        </FormField>
        <FormField label="Salary Expectation (Optional)" htmlFor="salary_expectation">
          <input
            id="salary_expectation"
            type="text"
            placeholder="E.g. $120k+"
            value={data.salary_expectation ?? ""}
            onChange={(event) =>
              onChange("salary_expectation", event.target.value.trim() ? event.target.value : null)
            }
            className={inputClassName}
          />
        </FormField>
        <FormField label="Preferred Locations (Optional)" htmlFor="preferred_locations">
          <CommaListInput
            id="preferred_locations"
            values={data.preferred_locations}
            placeholder="E.g. New York, London"
            onChange={(values) => onChange("preferred_locations", values)}
          />
        </FormField>
        <FormField label="Cover Letter Tone" htmlFor="cover_letter_tone">
          <SelectInput
            id="cover_letter_tone"
            options={COVER_LETTER_TONE_OPTIONS}
            value={data.cover_letter_tone}
            onChange={(value) => onChange("cover_letter_tone", value)}
          />
        </FormField>
      </div>
    </FormSection>
  );
}
