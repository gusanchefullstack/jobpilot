import { FormField, inputClassName } from "@/components/profile/FormField";
import { FormSection } from "@/components/profile/FormSection";
import { SelectInput } from "@/components/profile/SelectInput";
import { WORK_AUTHORIZATION_OPTIONS } from "@/lib/profile-options";
import type { ProfileFieldUpdater, ProfileFormData } from "@/types";

type Props = {
  data: ProfileFormData;
  onChange: ProfileFieldUpdater;
};

// Empty input → null, so the DB never stores blank strings.
const orNull = (value: string): string | null => (value.trim() ? value : null);

export function PersonalInfoSection({ data, onChange }: Props) {
  return (
    <FormSection title="Personal Info">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Full Name" htmlFor="full_name">
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            value={data.full_name ?? ""}
            onChange={(event) => onChange("full_name", orNull(event.target.value))}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Email" htmlFor="email">
          <input
            id="email"
            type="email"
            value={data.email ?? ""}
            disabled
            className={inputClassName}
          />
        </FormField>
        <FormField label="Phone Number" htmlFor="phone">
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 (555) 000-0000"
            value={data.phone ?? ""}
            onChange={(event) => onChange("phone", orNull(event.target.value))}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Location" htmlFor="location">
          <input
            id="location"
            type="text"
            placeholder="City, Country"
            value={data.location ?? ""}
            onChange={(event) => onChange("location", orNull(event.target.value))}
            className={inputClassName}
          />
        </FormField>
        <FormField label="LinkedIn URL" htmlFor="linkedin_url">
          <input
            id="linkedin_url"
            type="url"
            placeholder="https://linkedin.com/in/your-name"
            value={data.linkedin_url ?? ""}
            onChange={(event) => onChange("linkedin_url", orNull(event.target.value))}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Portfolio / GitHub" htmlFor="portfolio_url">
          <input
            id="portfolio_url"
            type="url"
            placeholder="https://github.com/your-name"
            value={data.portfolio_url ?? ""}
            onChange={(event) => onChange("portfolio_url", orNull(event.target.value))}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Work Authorization" htmlFor="work_authorization">
          <SelectInput
            id="work_authorization"
            options={WORK_AUTHORIZATION_OPTIONS}
            value={data.work_authorization}
            onChange={(value) => onChange("work_authorization", value)}
          />
        </FormField>
      </div>
    </FormSection>
  );
}
