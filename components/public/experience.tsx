import { type Experience as ExperienceItem, type ExperienceCategory, experienceProof } from "@/lib/types";
import { ProofViewer } from "./proof-viewer";
import { Reveal } from "./reveal";
import { Section } from "./section";

const CATEGORY_LABELS: Record<ExperienceCategory, string> = {
  va: "Virtual assistance",
  engineering: "Teaching & education", // stored as "engineering" in the database
  business: "Business",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2025-06-01" -> "Jun 2025". Done by hand to avoid time-zone surprises.
function formatMonth(date: string) {
  const [year, month] = date.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

export function Experience({ items, tinted }: { items: ExperienceItem[]; tinted: boolean }) {
  if (items.length === 0) return null;

  return (
    <Section id="experience" eyebrow="Experience" title="Where I've worked" tinted={tinted}>
      {/* Résumé-style rows: dates on the left, the job on the right, thin lines between */}
      <ol className="divide-y divide-border border-y border-border">
        {items.map((item, i) => (
          <li key={item.id}>
            <Reveal
              delay={Math.min(i, 3) * 80}
              className="grid gap-3 py-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-10"
            >
              <div>
                <p className="font-mono text-sm text-accent-text">
                  {formatMonth(item.start_date)} – {item.end_date ? formatMonth(item.end_date) : "Present"}
                </p>
                <p className="mt-1 text-xs font-semibold tracking-[0.15em] text-muted uppercase">
                  {CATEGORY_LABELS[item.category]}
                </p>
              </div>
              <div>
                <h3 className="text-xl font-bold">{item.role}</h3>
                <p className="mt-0.5 font-medium text-primary-dark">{item.organization}</p>
                <p className="mt-3 max-w-2xl leading-relaxed text-muted">{item.description}</p>
                {experienceProof(item).length > 0 && (
                  <ProofViewer items={experienceProof(item)} title={`${item.role}, ${item.organization}`} />
                )}
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
