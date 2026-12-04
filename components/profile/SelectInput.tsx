import { ChevronDown } from "lucide-react";

import { inputClassName } from "@/components/profile/FormField";
import { parseOption, type Option } from "@/lib/profile-options";

type Props<T extends string> = {
  id: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  placeholder?: string;
};

export function SelectInput<T extends string>({
  id,
  options,
  value,
  onChange,
  placeholder = "Select…",
}: Props<T>) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(parseOption(options, event.target.value))}
        className={`${inputClassName} appearance-none pr-9`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
      />
    </div>
  );
}
