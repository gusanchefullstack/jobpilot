import { Trash2 } from "lucide-react";

import { FormField, inputClassName } from "@/components/profile/FormField";
import type { WorkExperience } from "@/types";

type Props = {
  role: WorkExperience;
  index: number;
  onChange: (role: WorkExperience) => void;
  onRemove: () => void;
};

export function WorkExperienceItem({ role, index, onChange, onRemove }: Props) {
  const id = (field: string): string => `work_${index}_${field}`;

  return (
    <div className="rounded-xl border border-border bg-surface-secondary p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-text-secondary">Role {index + 1}</p>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove role ${index + 1}`}
          className="rounded-sm p-1 text-text-muted hover:text-error"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Company Name" htmlFor={id("company")}>
          <input
            id={id("company")}
            type="text"
            value={role.company}
            onChange={(event) => onChange({ ...role, company: event.target.value })}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Job Title" htmlFor={id("title")}>
          <input
            id={id("title")}
            type="text"
            value={role.title}
            onChange={(event) => onChange({ ...role, title: event.target.value })}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Start Date" htmlFor={id("start")}>
          <input
            id={id("start")}
            type="month"
            value={role.startDate}
            onChange={(event) => onChange({ ...role, startDate: event.target.value })}
            className={inputClassName}
          />
        </FormField>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={id("end")}
              className="text-xs font-medium tracking-wide text-text-dark uppercase"
            >
              End Date
            </label>
            <label className="flex items-center gap-1.5 text-xs text-text-dark">
              <input
                type="checkbox"
                checked={role.isCurrent}
                onChange={(event) =>
                  onChange({
                    ...role,
                    isCurrent: event.target.checked,
                    endDate: event.target.checked ? null : role.endDate,
                  })
                }
                className="size-3.5 accent-accent"
              />
              Currently working here
            </label>
          </div>
          <input
            id={id("end")}
            type="month"
            value={role.endDate ?? ""}
            disabled={role.isCurrent}
            onChange={(event) => onChange({ ...role, endDate: event.target.value || null })}
            className={inputClassName}
          />
        </div>
        <FormField label="Key Responsibilities" htmlFor={id("responsibilities")} className="md:col-span-2">
          <textarea
            id={id("responsibilities")}
            rows={3}
            value={role.responsibilities}
            placeholder="What you built, owned, or improved"
            onChange={(event) => onChange({ ...role, responsibilities: event.target.value })}
            className={inputClassName}
          />
        </FormField>
      </div>
    </div>
  );
}
