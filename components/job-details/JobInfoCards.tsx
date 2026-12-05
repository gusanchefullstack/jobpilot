import { Briefcase, Calendar, DollarSign, MapPin, type LucideIcon } from "lucide-react";

type InfoCard = {
  label: string;
  value: string | null;
  icon: LucideIcon;
  tileClassName: string;
  dateTime?: string;
};

type Props = {
  salary: string | null;
  location: string | null;
  jobType: string | null;
  foundAtLabel: string;
  foundAt: string;
};

export function JobInfoCards({ salary, location, jobType, foundAtLabel, foundAt }: Props) {
  const cards: InfoCard[] = [
    { label: "Salary est.", value: salary, icon: DollarSign, tileClassName: "bg-success-lightest text-success" },
    { label: "Location", value: location, icon: MapPin, tileClassName: "bg-info-lightest text-info-dark" },
    { label: "Job type", value: jobType, icon: Briefcase, tileClassName: "bg-accent-muted text-accent" },
    {
      label: "Date found",
      value: foundAtLabel,
      icon: Calendar,
      tileClassName: "bg-surface-secondary text-text-secondary",
      dateTime: foundAt,
    },
  ];

  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, tileClassName, dateTime }) => (
        <div
          key={label}
          className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm"
        >
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tileClassName}`}>
            <Icon aria-hidden className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-xs font-medium tracking-wide text-text-secondary uppercase">{label}</dt>
            <dd className="truncate text-sm font-semibold text-text-primary" title={value ?? undefined}>
              {value ? (dateTime ? <time dateTime={dateTime}>{value}</time> : value) : <span className="text-text-muted">—</span>}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
