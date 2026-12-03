"use client";

import { ArrowRight, MessageCircle, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// A profile's short promo video (Admin > Profiles > Promo video).
// - Plays muted (so browsers allow it, iPhone included) only while it's on
//   screen, and pauses when it leaves. Never autoplays for visitors who prefer
//   reduced motion: they see the poster and a play button.
// - Big Pause/Play and Sound buttons, easy to tap on a phone. They stay hidden
//   until the mouse is over the video (on a phone: a tap shows them for a few
//   seconds; with the keyboard: when one of them has focus).
// - Plays once; at the end: Replay, Hire me, and WhatsApp.
// - Counts a play and a "watched to the end" once per page visit (not the
//   admin's own visits, see /api/promo-video).
// The file is served as-is (not through Next.js image optimization).

export function PromoVideo({
  src,
  poster,
  caption,
  label,
  profileId,
  whatsappUrl,
}: {
  src: string;
  poster: string | null;
  caption: string;
  label: string; // e.g. "Jane Cruz 30-second intro video"
  profileId: string;
  whatsappUrl: string | null;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);
  const [touched, setTouched] = useState(false); // a tap on a phone shows the buttons for a moment
  const touchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(touchTimer.current), []);
  const showForTouch = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return; // the mouse uses hover
    setTouched(true);
    clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => setTouched(false), 3000);
  };
  const pausedByVisitor = useRef(false);
  const counted = useRef({ play: false, complete: false });

  const count = (kind: "play" | "complete") => {
    if (counted.current[kind]) return;
    counted.current[kind] = true;
    fetch("/api/promo-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, kind }),
      keepalive: true,
    }).catch(() => {});
  };

  // Play while on screen, pause when it leaves (no autoplay with reduced motion)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!reduced && !pausedByVisitor.current && !video.ended) video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      pausedByVisitor.current = false;
      if (video.ended) setEnded(false);
      video.play().catch(() => {});
    } else {
      pausedByVisitor.current = true;
      video.pause();
    }
  };

  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    pausedByVisitor.current = false;
    setEnded(false);
    video.currentTime = 0;
    video.play().catch(() => {});
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    // Turning the sound on also starts it if it was waiting
    if (!video.muted && video.paused && !video.ended) {
      pausedByVisitor.current = false;
      video.play().catch(() => {});
    }
  };

  const round =
    "flex size-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <figure id="intro-video" className="mx-auto w-full max-w-[360px] scroll-mt-24">
      <div
        onPointerDown={showForTouch}
        className="group relative aspect-9/16 overflow-hidden rounded-2xl border border-border bg-slate-950 shadow-xl shadow-black/20"
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster ?? undefined}
          muted
          playsInline
          preload="metadata"
          aria-label={label}
          onPlay={() => {
            setPlaying(true);
            count("play");
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            count("complete");
          }}
          className="size-full object-cover"
        />

        {/* Not playing yet (or paused): a big play button in the middle */}
        {!playing && !ended && (
          <button
            type="button"
            onClick={toggle}
            aria-label={`Play: ${label}`}
            className="absolute inset-0 flex items-center justify-center bg-black/10 transition hover:bg-black/20"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <Play className="size-7 translate-x-0.5" aria-hidden />
            </span>
          </button>
        )}

        {/* Finished: replay, or get in touch */}
        {ended && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 p-6 text-center backdrop-blur-sm">
            <p className="text-lg font-semibold text-white">Thanks for watching!</p>
            <button
              type="button"
              onClick={replay}
              className="inline-flex w-full max-w-72 items-center justify-center gap-2 rounded-full border border-white/40 px-4 py-3 font-semibold text-white transition hover:bg-white/10"
            >
              <RotateCcw className="size-4" aria-hidden /> Replay
            </button>
            <a
              href="#contact"
              data-hire-me
              className="inline-flex w-full max-w-72 items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:shadow-lg hover:shadow-primary/40"
            >
              Hire me <ArrowRight className="size-4" aria-hidden />
            </a>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full max-w-72 items-center justify-center gap-2 rounded-full bg-[#25d366] px-4 py-3 font-semibold text-[#0b1f12] transition hover:brightness-105"
              >
                <MessageCircle className="size-4" aria-hidden /> Message me on WhatsApp
              </a>
            )}
          </div>
        )}

        {/* Pause/Play and Sound, bottom-left (the floating chat and WhatsApp
            buttons are on the right). Hidden until hovered, tapped or focused. */}
        {!ended && (
          <div
            className={`absolute bottom-3 left-3 flex gap-2 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100 ${
              touched ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause video" : "Play video"}
              className={round}
            >
              {playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={muted ? "Turn sound on" : "Turn sound off"}
              aria-pressed={!muted}
              className={round}
            >
              {muted ? (
                <VolumeX className="size-5" aria-hidden />
              ) : (
                <Volume2 className="size-5" aria-hidden />
              )}
            </button>
          </div>
        )}
      </div>
      {/* The caption isn't shown on the page; screen readers still read it */}
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}
