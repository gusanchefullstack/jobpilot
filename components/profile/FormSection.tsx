type Props = {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
};

// One labelled group inside the Profile Information card, divided by a top border.
export function FormSection({ title, action, children }: Props) {
  return (
    <fieldset className="border-t border-border pt-8">
      <div className="mb-5 flex items-center justify-between">
        <legend className="float-left text-base font-semibold text-text-primary">{title}</legend>
        {action}
      </div>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}
