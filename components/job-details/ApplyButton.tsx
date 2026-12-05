type Props = {
  company: string;
  sourceUrl: string | null;
};

export function ApplyButton({ company, sourceUrl }: Props) {
  if (!sourceUrl) return null;
  return (
    <a
      href={sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-12 w-full items-center justify-center rounded-lg bg-accent px-4 text-base font-medium text-accent-foreground shadow-sm hover:bg-accent-dark"
    >
      Apply Now at {company}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
