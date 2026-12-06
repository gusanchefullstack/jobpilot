import { Check, X, type LucideIcon } from "lucide-react";

import { detailCardClassName, eyebrowTitleClassName } from "@/components/job-details/styles";

type SkillGroupProps = {
  label: string;
  skills: string[];
  icon: LucideIcon;
  badgeClassName: string;
};

function SkillGroup({ label, skills, icon: Icon, badgeClassName }: SkillGroupProps) {
  return (
    <div>
      <h3 className="text-sm text-text-secondary">{label}</h3>
      {skills.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li
              key={skill}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${badgeClassName}`}
            >
              <Icon aria-hidden className="size-3.5" />
              {skill}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-text-muted">None</p>
      )}
    </div>
  );
}

type Props = {
  matchedSkills: string[];
  missingSkills: string[];
};

// Only rendered for scored jobs (unscored jobs have no skill lists).
export function SkillsComparison({ matchedSkills, missingSkills }: Props) {
  return (
    <section aria-labelledby="skills-title" className={detailCardClassName}>
      <h2 id="skills-title" className={eyebrowTitleClassName}>
        Required skills vs your profile
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        <SkillGroup
          label="You have"
          skills={matchedSkills}
          icon={Check}
          badgeClassName="bg-success-lightest text-success-foreground"
        />
        <SkillGroup
          label="Gap skills"
          skills={missingSkills}
          icon={X}
          badgeClassName="bg-accent-muted text-accent"
        />
      </div>
    </section>
  );
}
