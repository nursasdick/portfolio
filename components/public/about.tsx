import { CircleCheck, Clock, MapPin } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { Reveal } from "./reveal";
import { Section } from "./section";
import { SiteImage } from "./site-image";

// About: the first paragraph of his About text as a large quote on the left;
// the rest of the text, where he's based, and "How I work" on the right.
export function About({
  settings,
  tinted,
  withPhoto = false,
}: {
  settings: SiteSettings;
  tinted: boolean;
  // On profiles with a promo video, the photo moves here (the video takes its
  // spot in the hero): it goes under the quote
  withPhoto?: boolean;
}) {
  // Blank lines in the about text become separate paragraphs.
  const [lead, ...rest] = settings.about.split(/\n\s*\n/);
  const values = (settings.work_values ?? []).filter((v) => v.title.trim());

  return (
    <Section id="about" eyebrow="About" title="A bit about me" tinted={tinted}>
      <div className="grid gap-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <Reveal>
          <blockquote className="relative border-l-4 border-accent pl-6 sm:pl-8">
            <span
              aria-hidden
              className="absolute -top-10 left-4 font-serif text-8xl leading-none text-accent/25 sm:left-6"
            >
              &ldquo;
            </span>
            <p className="relative font-serif text-xl leading-snug font-medium text-pretty sm:text-2xl lg:text-[1.75rem]">
              {lead}
            </p>
            <footer className="mt-5 text-sm font-semibold tracking-[0.15em] text-muted uppercase">
              {settings.name}
            </footer>
          </blockquote>
          {withPhoto && (
            <SiteImage
              src={settings.photo_url}
              alt={settings.name}
              sizes="(min-width: 768px) 256px, 60vw"
              variant="photo"
              placeholderLabel="Your photo"
              className="mt-10 aspect-3/4 w-full max-w-64 rounded-2xl rounded-tr-[4rem] border border-border"
            />
          )}
        </Reveal>

        <div className="space-y-8">
          {rest.length > 0 && (
            <Reveal className="space-y-4 text-lg leading-relaxed text-muted">
              {rest.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </Reveal>
          )}

          <Reveal delay={100}>
            <ul className="flex flex-wrap gap-x-6 gap-y-3 border-y border-border py-4 text-sm">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-accent-text" aria-hidden />
                Based in the Philippines (UTC+8)
              </li>
              <li className="flex items-center gap-2">
                <Clock className="size-4 text-accent-text" aria-hidden />
                {settings.reply_time_text}
              </li>
            </ul>
          </Reveal>

          {/* "How I work": short values, edited in Admin > Site settings */}
          {values.length > 0 && (
            <Reveal delay={200}>
              <section aria-labelledby="values-title">
                <h3 id="values-title" className="text-xl font-bold">
                  How I work
                </h3>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                  {values.map((value) => (
                    <li key={value.title} className="flex gap-3">
                      <CircleCheck className="mt-0.5 size-5 shrink-0 text-accent-text" aria-hidden />
                      <div>
                        <p className="font-semibold">{value.title}</p>
                        {value.text && <p className="mt-0.5 text-sm text-muted">{value.text}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          )}
        </div>
      </div>
    </Section>
  );
}
