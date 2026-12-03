"use client";

import { ArrowLeft, Check, Link2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

// An article's links back to the profile the visitor came from (?from=slug in
// the link they clicked), falling back to the main page. Read in the browser,
// so the article page itself stays the same for everyone (one canonical URL).

export type ProfileLinkTarget = { slug: string; label: string; href: string };

function useFrom(profiles: ProfileLinkTarget[], fallback: ProfileLinkTarget) {
  const from = useSearchParams().get("from");
  return profiles.find((p) => p.slug === from) ?? fallback;
}

export function BackToProfile({
  profiles,
  fallback,
}: {
  profiles: ProfileLinkTarget[];
  fallback: ProfileLinkTarget;
}) {
  const target = useFrom(profiles, fallback);
  return (
    <Link
      href={target.href}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary-dark hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden /> Back to {target.label}
    </Link>
  );
}

export function PortfolioLink({
  profiles,
  fallback,
  className,
  children,
}: {
  profiles: ProfileLinkTarget[];
  fallback: ProfileLinkTarget;
  className: string;
  children: React.ReactNode;
}) {
  const target = useFrom(profiles, fallback);
  return (
    <Link href={target.href} className={className}>
      {children}
    </Link>
  );
}

/** "Copy link": copies the article's address. */
export function CopyLinkButton({ url, className }: { url: string; className: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: nothing to do
        }
      }}
      className={className}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
      {copied ? "Link copied" : "Copy link"}
      <span className="sr-only" aria-live="polite">
        {copied ? "The article's link is copied" : ""}
      </span>
    </button>
  );
}
