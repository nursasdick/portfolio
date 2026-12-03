import { ArrowRight, Plus } from "lucide-react";
import type { Faq as FaqItem } from "@/lib/types";
import { Reveal } from "./reveal";
import { Section } from "./section";

// Frequently asked questions: the heading stays on the left while the
// questions scroll on the right. Uses the built-in <details> element: works
// without JavaScript and with keyboards/screen readers.
export function Faq({ items, tinted }: { items: FaqItem[]; tinted: boolean }) {
  if (items.length === 0) return null;

  return (
    <Section
      id="faq"
      eyebrow="FAQ"
      title="Questions clients ask"
      tinted={tinted}
      side
      headingExtra={
        <a
          href="#contact"
          className="group mt-6 inline-flex items-center gap-2 font-semibold text-primary-dark"
        >
          Something else? Ask me
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </a>
      }
    >
      <Reveal>
        <ul className="border-t border-border">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="stagger-child border-b border-border"
              style={{ "--i": i } as React.CSSProperties}
            >
              <details className="group">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 font-serif text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-accent-text transition group-open:rotate-45 group-open:border-accent group-open:bg-accent group-open:text-white">
                    <Plus className="size-4" aria-hidden />
                  </span>
                </summary>
                <p className="-mt-2 max-w-2xl pr-14 pb-6 leading-relaxed whitespace-pre-line text-muted">
                  {item.answer}
                </p>
              </details>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}
