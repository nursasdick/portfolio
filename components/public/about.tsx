import { CircleCheck, Clock, MapPin } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { Reveal } from "./reveal";
import { Section } from "./section";
import { SiteImage } from "./site-image";

export function About({
  settings,
  tinted,
  withPhoto = false,
}: {
  settings: SiteSettings;
  tinted: boolean;
  // On profiles with a promo video, the photo moves here (the video takes its
  // spot in the hero): photo | text | cards on desktop
  withPhoto?: boolean;
}) {
  // Blank lines in the about text become separate paragraphs.
  const paragraphs = settings.about.split(/\n\s*\n/);
  const values = (settings.work_values ?? []).filter((v) => v.title.trim());

  return (
    <Section id="about" eyebrow="About" title="A bit about me" tinted={tinted}>
      <div
        className={`grid gap-10 ${
          withPhoto
            ? "md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,2fr)_minmax(0,1fr)]"
            : "md:grid-cols-[2fr_1fr]"
        }`}
      >
        {withPhoto && (
          <Reveal className="mx-auto w-full max-w-xs md:max-w-none">
            <SiteImage
              src={settings.photo_url}
              alt={settings.name}
              sizes="(min-width: 1024px) 224px, (min-width: 768px) 208px, 320px"
              variant="photo"
              placeholderLabel="Your photo"
              className="aspect-3/4 rounded-2xl border border-border"
            />
          </Reveal>
        )}
        <Reveal className="space-y-4 text-lg leading-relaxed">
          {paragraphs.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </Reveal>
        <div className={`space-y-5 ${withPhoto ? "md:col-start-2 lg:col-start-3" : ""}`}>
          <Reveal delay={100}>
            <ul className="space-y-3 rounded-xl border border-border bg-surface p-6 text-sm">
              <li className="flex items-center gap-3">
                <MapPin className="size-5 text-primary" aria-hidden />
                Based in the Philippines (UTC+8)
              </li>
              <li className="flex items-center gap-3">
                <Clock className="size-5 text-primary" aria-hidden />
                {settings.reply_time_text}
              </li>
            </ul>
          </Reveal>

          {/* "How I work": short values, edited in Admin > Site settings */}
          {values.length > 0 && (
            <Reveal delay={200}>
              <section
                aria-labelledby="values-title"
                className="rounded-xl border border-border bg-surface p-6"
              >
                <h3
                  id="values-title"
                  className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase"
                >
                  How I work
                </h3>
                <ul className="mt-4 space-y-4">
                  {values.map((value) => (
                    <li key={value.title} className="flex gap-3">
                      <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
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
