// Shared input classes for the profile form — tokens only (ui-rules → Form Inputs).
export const inputClassName =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-text-secondary";

type Props = {
  label: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
};

export function FormField({ label, htmlFor, className, children }: Props) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-medium tracking-wide text-text-dark uppercase"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
