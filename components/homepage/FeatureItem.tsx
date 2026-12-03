type Props = {
  title: string;
  description: string;
  highlight?: "accent" | "success";
};

const HIGHLIGHT_CLASSES = {
  accent: "border-l-2 border-solid border-accent",
  success: "border-l-2 border-solid border-success-darker",
};

export function FeatureItem({ title, description, highlight }: Props) {
  const lineClasses = highlight
    ? HIGHLIGHT_CLASSES[highlight]
    : "border-l border-dashed border-border";

  return (
    <div className="border-t border-border pl-6 md:pl-12">
      <div className={`py-8 pr-6 pl-6 md:py-10 md:pr-8 ${lineClasses}`}>
        <h3 className="text-lg font-semibold text-text-darker md:text-xl">{title}</h3>
        <p className="mt-3 text-base leading-7 text-text-secondary md:leading-7.5">
          {description}
        </p>
      </div>
    </div>
  );
}
