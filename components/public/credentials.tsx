import { FileText, GraduationCap, Award } from "lucide-react";
import { type Certificate, type Education, educationYears } from "@/lib/types";
import { CertificateCard } from "./certificate-card";
import { ProofViewer } from "./proof-viewer";
import { Reveal } from "./reveal";
import { Section } from "./section";

// "Credentials": Education and Certificates together, in two columns
// (schools on the left, certificates and licenses on the right). If one side
// has nothing to show, the other takes the full width. Both keep the order
// set in admin, so whatever is first there (e.g. a teaching license) shows first.
export function Credentials({
  education,
  certificates,
  tinted,
}: {
  education: Education[];
  certificates: Certificate[];
  tinted: boolean;
}) {
  if (education.length === 0 && certificates.length === 0) return null;
  const both = education.length > 0 && certificates.length > 0;

  return (
    <Section id="education" eyebrow="Credentials" title="Education & licenses" tinted={tinted}>
      <div className={`grid gap-12 ${both ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16" : ""}`}>
        {education.length > 0 && (
          // Beside a long certificate list, the schools stay in view
          <div className={both ? "lg:sticky lg:top-28 lg:self-start" : ""}>
            <ColumnTitle Icon={GraduationCap}>Education</ColumnTitle>
            <ol className="mt-2 divide-y divide-border">
              {education.map((item, i) => (
                <li key={item.id}>
                  <Reveal delay={Math.min(i, 3) * 80} className="py-6">
                    <EducationItem item={item} />
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        )}

        {certificates.length > 0 && (
          // The nav's old "#certifications" links still land here
          <div id="certifications" className="scroll-mt-24">
            <ColumnTitle Icon={Award}>Certificates & licenses</ColumnTitle>
            <ul className={`mt-6 grid gap-6 sm:grid-cols-2 ${both ? "" : "lg:grid-cols-3"}`}>
              {certificates.map((certificate, i) => (
                <li key={certificate.id}>
                  <Reveal delay={(i % 2) * 120} className="h-full">
                    <CertificateCard certificate={certificate} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}

function ColumnTitle({ Icon, children }: { Icon: typeof Award; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 border-b-2 border-foreground pb-3 text-xl font-bold">
      <Icon className="size-5 text-accent-text" aria-hidden />
      {children}
    </h3>
  );
}

function EducationItem({ item }: { item: Education }) {
  const years = educationYears(item);
  const files = item.files ?? [];
  const photos = files.filter((f) => f.kind === "image");
  const pdfs = files.filter((f) => f.kind === "pdf");
  return (
    <>
      {years && <p className="font-mono text-sm text-accent-text">{years}</p>}
      <h4 className="mt-1 font-serif text-lg font-bold">{item.program}</h4>
      <p className="font-medium text-primary-dark">{item.school}</p>
      {item.location && <p className="text-sm text-muted">{item.location}</p>}
      {item.details && <p className="mt-3 leading-relaxed whitespace-pre-line text-muted">{item.details}</p>}
      {photos.length > 0 && (
        <ProofViewer
          items={photos.map(({ url, caption }) => ({ url, caption }))}
          title={`${item.program}, ${item.school}`}
          label="View diploma"
          eyebrow="Education"
          note="Watermarked preview copy, shared to confirm this education."
        />
      )}
      {pdfs.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {pdfs.map((pdf) => (
            <li key={pdf.url}>
              <a
                href={pdf.url}
                target="_blank"
                rel="noopener noreferrer"
                title={pdf.caption || undefined}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary-tint"
              >
                <FileText className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{pdf.name || "View PDF"}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
