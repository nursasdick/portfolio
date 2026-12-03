import { Reveal } from "./reveal";

// Shared wrapper for homepage sections: anchor id, spacing, and heading.
// Every section's heading looks the same: a short ember line + small label,
// then the serif title. `tinted` = the soft green background; `band` = the
// deep green band, where every color adapts on its own (.band in globals.css).
// `side` puts the heading in a left column that stays in view while the
// content on the right scrolls (FAQ); `headingExtra` goes under that heading.
export function Section({
  id,
  eyebrow,
  title,
  intro,
  tinted = false,
  band = false,
  side = false,
  headingExtra,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
  tinted?: boolean;
  band?: boolean;
  side?: boolean;
  headingExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const heading = (
    <Reveal>
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      <h2
        id={`${id}-title`}
        className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-[2.6rem] sm:leading-tight"
      >
        {title}
      </h2>
      {intro && <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>}
      {headingExtra}
    </Reveal>
  );
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-20 py-20 sm:py-28 ${band ? "band" : tinted ? "bg-primary-tint" : ""}`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {side ? (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">{heading}</div>
            <div>{children}</div>
          </div>
        ) : (
          <>
            {heading}
            <div className="mt-12">{children}</div>
          </>
        )}
      </div>
    </section>
  );
}

/** The small label above a heading: a short ember line, then uppercase text. */
export function SectionEyebrow({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`flex items-center gap-3 font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase ${className}`}
    >
      <span aria-hidden className="h-0.5 w-8 rounded-full bg-accent" />
      {children}
    </p>
  );
}
