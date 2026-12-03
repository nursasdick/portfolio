import { skillLogo } from "@/lib/brand-icons";
import type { Skill, SkillLogo as Logo } from "@/lib/types";
import { Reveal } from "./reveal";
import { Section } from "./section";
import { SkillLogo } from "./skill-logo";

const GROUPS = [
  { key: "admin", title: "Admin & office" },
  { key: "technical", title: "Technical" },
] as const;

// Skills as rows: the group name on the left, its items on the right.
// Tools with a logo (Xero, Gmail…) form the first row, as small logo chips;
// the rest (abilities like "Email management") are grouped below.
export function Skills({ items, tinted }: { items: Skill[]; tinted: boolean }) {
  if (items.length === 0) return null;

  const withLogos = items.map((skill) => ({ skill, logo: skillLogo(skill) }));
  const tools = withLogos.filter((x): x is { skill: Skill; logo: Logo } => x.logo !== null);
  const abilities = withLogos.filter((x) => x.logo === null).map((x) => x.skill);

  const rows = [
    ...(tools.length > 0
      ? [
          {
            title: "Tools I use",
            content: (
              <ul className="flex flex-wrap gap-2.5">
                {tools.map(({ skill, logo }, i) => (
                  <li key={skill.id} className="stagger-child" style={{ "--i": i } as React.CSSProperties}>
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pr-4 pl-1.5 text-sm font-medium">
                      <span className="logo-badge inline-flex size-7 items-center justify-center rounded-full bg-primary-tint dark:bg-slate-100">
                        <SkillLogo logo={logo} className="size-4" />
                      </span>
                      {skill.name}
                    </span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...GROUPS.map(({ key, title }) => ({
      title,
      skills: abilities.filter((s) => s.skill_group === key),
    }))
      .filter((g) => g.skills.length > 0)
      .map(({ title, skills }) => ({
        title,
        content: (
          // A plain list with ember dots, two columns on wider screens
          <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            {skills.map((skill, j) => (
              <li
                key={skill.id}
                className="stagger-child flex items-baseline gap-3"
                style={{ "--i": j } as React.CSSProperties}
              >
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 translate-y-[-0.15em] rounded-full bg-accent"
                />
                {skill.name}
              </li>
            ))}
          </ul>
        ),
      })),
  ];

  return (
    <Section id="skills" eyebrow="Skills & tools" title="What I work with" tinted={tinted}>
      <div className="border-t border-border">
        {rows.map((row, i) => (
          <Reveal
            key={row.title}
            delay={Math.min(i, 3) * 80}
            className="grid gap-4 border-b border-border py-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10"
          >
            <h3 className="text-xl font-bold">{row.title}</h3>
            {row.content}
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
