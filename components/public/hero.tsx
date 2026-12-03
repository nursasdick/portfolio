import { ArrowRight, CalendarDays, Clock, Download, MapPin, PlayCircle } from "lucide-react";
import type {
  AvailabilityStatus,
  FocusProfile,
  PromoVideo as Promo,
  Service,
  SiteSettings,
} from "@/lib/types";
import { Icon } from "./icon";
import { LocalTime } from "./local-time";
import { PromoVideo } from "./promo-video";
import { SiteImage } from "./site-image";

const STATUS_DOT: Record<AvailabilityStatus, string> = {
  available: "bg-emerald-500",
  limited: "bg-amber-500",
  booked: "bg-slate-400",
};

// The hero: on the left, a tall deep-green panel holding the photo (or the
// promo video), with an ember ring and a small card that says where he's based
// and how fast he replies; the text on the right. (On phones the text comes
// first.) Under both, a row of his main services.
export function Hero({
  settings,
  profile,
  services = [],
  promo,
}: {
  settings: SiteSettings;
  profile: FocusProfile;
  // Up to 3 services shown in a row under the hero (links to #services)
  services?: Service[];
  // This profile's promo video: it takes the photo's spot (the photo moves
  // into About), and a "Watch my 30-second intro" button is added
  promo?: Promo & { whatsappUrl: string | null };
}) {
  const status = settings.availability_status ?? "available";
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-[1fr_1.15fr] lg:gap-20">
        {/* Entrance: each part slides up one after another on page load (pure CSS,
            see .hero-in in globals.css, so it starts before any JavaScript runs).
            --i is each part's place in line. */}
        <div className="md:order-2">
          <span
            style={{ "--i": 0 } as React.CSSProperties}
            className="hero-in inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium"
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

          <p style={{ "--i": 1 } as React.CSSProperties} className="hero-in mt-7 font-serif text-xl">
            Hi, I&apos;m {settings.name}
            <span className="text-accent-text"> · {profile.label}</span>
          </p>
          <h1
            id="hero-title"
            style={{ "--i": 2 } as React.CSSProperties}
            className="hero-in hero-in-text mt-3 text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]"
          >
            {profile.headline}
          </h1>
          <p
            style={{ "--i": 3 } as React.CSSProperties}
            className="hero-in hero-in-text mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted"
          >
            {profile.pitch}
          </p>

          <div style={{ "--i": 4 } as React.CSSProperties} className="hero-in mt-9 flex flex-wrap gap-3">
            <a
              href="#contact"
              data-hire-me
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
            >
              Hire me{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </a>
            {settings.booking_url && (
              <a
                href={settings.booking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border-2 border-primary px-6 py-2.5 font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:bg-primary-tint"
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
                className="inline-flex items-center gap-2 rounded-full border-2 border-border px-6 py-2.5 font-semibold transition hover:border-primary"
              >
                <Download className="size-4" aria-hidden /> Download résumé
              </a>
            ) : (
              // No résumé uploaded for this profile yet
              <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border-2 border-dashed border-border px-6 py-2.5 font-semibold text-muted">
                <Download className="size-4" aria-hidden /> Résumé coming soon
              </span>
            )}
            {promo && (
              <a
                href="#intro-video"
                className="inline-flex items-center gap-2 rounded-full border-2 border-border px-6 py-2.5 font-semibold transition hover:border-primary"
              >
                <PlayCircle className="size-4" aria-hidden /> Watch my 30-second intro
              </a>
            )}
          </div>

          <div style={{ "--i": 5 } as React.CSSProperties} className="hero-in">
            <LocalTime className="mt-7" />
          </div>
        </div>

        <div
          style={{ "--i": 2 } as React.CSSProperties}
          className="hero-in hero-in-photo relative mx-auto w-full max-w-sm md:max-w-none"
        >
          {/* Ember ring peeking out behind the panel's corner (decoration) */}
          <div
            aria-hidden
            className="absolute -top-7 -left-4 size-28 rounded-full border-[10px] border-accent sm:-left-7 sm:size-32"
          />
          {/* The deep green panel: a big rounded top-right corner, the photo inside */}
          <div className="band relative rounded-[2rem] rounded-tr-[6rem] p-5 sm:p-7">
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
              <SiteImage
                src={settings.photo_url}
                alt={settings.name}
                sizes="(min-width: 768px) 440px, 90vw"
                priority
                variant="photo"
                placeholderLabel="Your photo"
                className="aspect-4/5 rounded-[1.5rem] rounded-tr-[5rem]"
              />
            )}
          </div>
          {/* Where he's based and how fast he replies */}
          <ul className="absolute -right-3 -bottom-6 space-y-1.5 rounded-xl border border-border bg-surface px-4 py-3 text-sm shadow-xl shadow-black/10 sm:-right-8">
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-accent-text" aria-hidden /> Based in the Philippines
            </li>
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-accent-text" aria-hidden /> {settings.reply_time_text}
            </li>
          </ul>
        </div>
      </div>

      {/* His main services, in a row under the hero */}
      {services.length > 0 && (
        <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
          <ul
            style={{ "--i": 6 } as React.CSSProperties}
            className="hero-in grid border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-border"
          >
            {services.map((service) => (
              <li key={service.id} className="border-b border-border last:border-b-0 sm:border-b-0">
                <a
                  href="#services"
                  className="group flex items-center gap-4 px-2 py-5 transition-colors hover:text-primary-dark sm:px-6"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-tint text-accent-text">
                    <Icon name={service.icon} className="size-5" />
                  </span>
                  <span className="font-serif text-lg font-bold">{service.title}</span>
                  <ArrowRight
                    className="ml-auto size-4 text-muted transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
