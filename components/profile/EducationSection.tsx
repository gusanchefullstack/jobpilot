import { FormField, inputClassName } from "@/components/profile/FormField";
import { FormSection } from "@/components/profile/FormSection";
import { SelectInput } from "@/components/profile/SelectInput";
import { DEGREE_OPTIONS } from "@/lib/profile-options";
import type { Education, ProfileFieldUpdater } from "@/types";

type Props = {
  education: Education | null;
  onChange: ProfileFieldUpdater;
};

const EMPTY_EDUCATION: Education = {
  degree: "",
  fieldOfStudy: "",
  institution: "",
  graduationYear: null,
};

export function EducationSection({ education, onChange }: Props) {
  const current = education ?? EMPTY_EDUCATION;

  function update(patch: Partial<Education>) {
    const next = { ...current, ...patch };
    const isEmpty =
      !next.degree && !next.fieldOfStudy.trim() && !next.institution.trim() && next.graduationYear === null;
    onChange("education", isEmpty ? null : next);
  }

  return (
    <FormSection title="Education">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Highest Degree" htmlFor="degree">
          <SelectInput
            id="degree"
            options={DEGREE_OPTIONS}
            value={current.degree || null}
            onChange={(value) => update({ degree: value ?? "" })}
          />
        </FormField>
        <FormField label="Field of Study" htmlFor="field_of_study">
          <input
            id="field_of_study"
            type="text"
            placeholder="E.g. Computer Science"
            value={current.fieldOfStudy}
            onChange={(event) => update({ fieldOfStudy: event.target.value })}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Institution Name" htmlFor="institution">
          <input
            id="institution"
            type="text"
            placeholder="E.g. State University"
            value={current.institution}
            onChange={(event) => update({ institution: event.target.value })}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Graduation Year" htmlFor="graduation_year">
          <input
            id="graduation_year"
            type="number"
            inputMode="numeric"
            min={1950}
            max={2100}
            placeholder="YYYY"
            value={current.graduationYear ?? ""}
            onChange={(event) =>
              update({
                graduationYear: event.target.value === "" ? null : Number(event.target.value),
              })
            }
            className={inputClassName}
          />
        </FormField>
      </div>
    </FormSection>
  );
}
