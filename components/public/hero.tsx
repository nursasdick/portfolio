import { ArrowRight, CalendarDays, Download, PlayCircle } from "lucide-react";
import type { AvailabilityStatus, FocusProfile, PromoVideo as Promo, SiteSettings } from "@/lib/types";
import { LocalTime } from "./local-time";
import { PromoVideo } from "./promo-video";
import { SiteImage } from "./site-image";

const STATUS_DOT: Record<AvailabilityStatus, string> = {
  available: "bg-emerald-500",
  limited: "bg-amber-500",
  booked: "bg-slate-400",
};

export function Hero({
  settings,
  profile,
  promo,
}: {
  settings: SiteSettings;
  profile: FocusProfile;
  // This profile's promo video: it takes the photo's spot (the photo moves
  // into About), and a "Watch my 30-second intro" button is added
  promo?: Promo & { whatsappUrl: string | null };
}) {
  const status = settings.availability_status ?? "available";
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* Soft brand-color glows drifting slowly behind the hero (decoration only) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 right-[-10%] size-112 animate-drift rounded-full bg-primary/15 blur-3xl dark:bg-primary/10" />
        <div className="absolute bottom-[-30%] left-[-15%] size-96 animate-drift-slow rounded-full bg-primary/10 blur-3xl dark:bg-primary/[0.07]" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-[1.3fr_1fr]">
        {/* Entrance: each part slides up one after another on page load (pure CSS,
            see .hero-in in globals.css, so it starts before any JavaScript runs).
            --i is each part's place in line. */}
        <div>
          <span
            style={{ "--i": 0 } as React.CSSProperties}
            className="hero-in inline-flex items-center gap-2 rounded-full border border-primary bg-primary-tint px-3 py-1 text-sm font-medium text-primary-dark"
          >
            {/* Status light: green and pulsing when available, amber when limited,
                gray when booked (set in Admin > Site settings) */}
            <span className="relative flex size-2" aria-hidden>
              {status === "available" && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              )}
              <span className={`relative inline-flex size-2 rounded-full ${STATUS_DOT[status]}`} />
            </span>
            {settings.availability_text}
          </span>

          <p
            style={{ "--i": 1 } as React.CSSProperties}
            className="hero-in mt-6 font-mono text-sm text-muted"
          >
            {settings.name} · {profile.label}
          </p>
          <h1
            id="hero-title"
            style={{ "--i": 2 } as React.CSSProperties}
            className="hero-in hero-in-text mt-2 text-4xl font-bold tracking-tight text-balance sm:text-5xl"
          >
            {profile.headline}
          </h1>
          <p
            style={{ "--i": 3 } as React.CSSProperties}
            className="hero-in hero-in-text mt-5 max-w-xl text-lg text-pretty text-muted"
          >
            {profile.pitch}
          </p>

          <div style={{ "--i": 4 } as React.CSSProperties} className="hero-in mt-8 flex flex-wrap gap-3">
            <a
              href="#contact"
              data-hire-me
              className="group inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/40"
            >
              Hire me{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </a>
            {settings.booking_url && (
              <a
                href={settings.booking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-primary px-5 py-3 font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:bg-primary-tint"
              >
                <CalendarDays className="size-4" aria-hidden /> Book a call
              </a>
            )}
            {profile.resume_url ? (
              // Goes through /resume/[slug], which counts the download, then opens the PDF
              <a
                href={`/resume/${profile.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 font-semibold transition hover:bg-primary-tint"
              >
                <Download className="size-4" aria-hidden /> Download résumé
              </a>
            ) : (
              // No résumé uploaded for this profile yet
              <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-dashed border-border px-5 py-3 font-semibold text-muted">
                <Download className="size-4" aria-hidden /> Résumé coming soon
              </span>
            )}
            {promo && (
              <a
                href="#intro-video"
                className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 font-semibold transition hover:bg-primary-tint"
              >
                <PlayCircle className="size-4" aria-hidden /> Watch my 30-second intro
              </a>
            )}
          </div>

          <div style={{ "--i": 5 } as React.CSSProperties} className="hero-in">
            <LocalTime className="mt-6" />
          </div>
        </div>

        <div
          style={{ "--i": 2 } as React.CSSProperties}
          className="hero-in hero-in-photo mx-auto w-full max-w-sm"
        >
          {promo ? (
            <PromoVideo
              src={promo.url}
              poster={promo.poster}
              caption={promo.caption}
              label={`${settings.name} 30-second intro video`}
              profileId={profile.id}
              whatsappUrl={promo.whatsappUrl}
            />
          ) : (
            /* The photo floats up and down slowly once it has slid in. */
            <div className="relative animate-float">
              {/* Offset brand-color frame behind the photo */}
              <div
                className="absolute inset-0 translate-x-3 translate-y-3 rounded-3xl border-2 border-primary"
                aria-hidden
              />
              <SiteImage
                src={settings.photo_url}
                alt={settings.name}
                sizes="(min-width: 768px) 384px, 90vw"
                priority
                variant="photo"
                placeholderLabel="Your photo"
                className="relative aspect-4/5 rounded-3xl border border-border"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
