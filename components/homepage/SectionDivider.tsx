type Props = {
  hatched?: boolean;
};

export function SectionDivider({ hatched = true }: Props) {
  return (
    <div
      aria-hidden
      className={`h-14 border-y border-border md:h-20 ${hatched ? "bg-hatch" : "bg-surface"}`}
    />
  );
}
