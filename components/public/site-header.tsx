"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SectionKey } from "@/lib/types";

// Link text for each homepage section. Contact isn't in the desktop links:
// the "Hire me" button goes there.
const NAV_LABELS: Record<SectionKey, string> = {
  about: "About",
  services: "Services",
  experience: "Experience",
  samples: "Samples",
  projects: "Projects",
  skills: "Skills",
  education: "Credentials", // Education + Certificates, shown together
  certifications: "Credentials",
  testimonials: "Reviews",
  faq: "FAQ",
  blog: "Blog",
  contact: "Contact",
};

// The links follow the Homepage Section order set in Admin > Profiles, and
// only list sections that have something to show.
export function SiteHeader({
  name,
  nav,
}: {
  name: string;
  nav: { main: SectionKey[]; mainSlug: string | null; byProfile: Record<string, SectionKey[]> };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // "/for/engineer" (and its blog, "/for/engineer/blog") uses that profile's
  // sections; every other page uses the main one's
  const profileSlug = pathname.startsWith("/for/") ? pathname.split("/")[2] : undefined;
  // On a homepage ("/" or "/for/..."), "#about" scrolls on the same page. On a
  // profile's blog, the links go back to that profile; on other pages (like a
  // project), to the main homepage.
  const onHomepage =
    pathname === "/" || (!!profileSlug && pathname.replace(/\/$/, "") === `/for/${profileSlug}`);
  const base = onHomepage ? "" : profileSlug ? `/for/${profileSlug}` : "/";
  const sections = (profileSlug && nav.byProfile[profileSlug]) || nav.main;
  const blogSlug = profileSlug && nav.byProfile[profileSlug] ? profileSlug : nav.mainSlug;
  // Blog has its own pages; every other link jumps to a homepage section
  const links = sections.map((key) => ({
    key,
    href: key === "blog" ? `/for/${blogSlug}/blog` : `${base}#${key}`,
    label: NAV_LABELS[key],
  }));
  const desktopLinks = links.filter((link) => link.key !== "contact");
  // The full row of links needs room: up to 8 fit from laptop width (1024px),
  // more need a wider screen. Below that, the menu button shows them instead.
  const wide = desktopLinks.length > 8;
  // 11 or more: a little less space around each one so the row stays on one line
  const tight = desktopLinks.length > 10;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href={onHomepage ? pathname : base}
          className="font-serif text-xl font-bold tracking-tight whitespace-nowrap"
        >
          {name}
          <span className="text-accent" aria-hidden>
            .
          </span>
        </Link>

        <nav aria-label="Main" className={wide ? "hidden xl:block" : "hidden lg:block"}>
          <ul className="flex items-center gap-1">
            {desktopLinks.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap text-muted transition-colors after:absolute after:inset-x-2 after:bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform hover:text-foreground hover:after:scale-x-100 ${tight ? "px-2" : "px-3"}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href={base + "#contact"}
            data-hire-me
            className="hidden rounded-full bg-primary px-5 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30 sm:inline-flex"
          >
            Hire me
          </a>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className={`inline-flex size-10 items-center justify-center rounded-full border border-border ${
              wide ? "xl:hidden" : "lg:hidden"
            }`}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className={`border-t border-border ${wide ? "xl:hidden" : "lg:hidden"}`}
        >
          <ul className="mx-auto max-w-6xl px-4 py-2">
            {links.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-3 font-medium hover:bg-primary-tint"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
