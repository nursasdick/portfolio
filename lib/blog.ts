// The blog (Admin > Blog): post shapes, settings, and small helpers shared by
// the admin and the public pages. Pure logic, no database calls.

export type BlogStatus = "draft" | "published" | "scheduled";

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string; // Markdown
  cover_url: string | null;
  cover_alt: string;
  category: string;
  tags: string[];
  show_for: string[]; // profile IDs
  status: BlogStatus;
  publish_at: string | null; // scheduled: when it goes live
  published_at: string | null;
  featured: boolean;
  meta_title: string;
  meta_description: string;
  created_at: string;
  updated_at: string;
};

export type BlogSettings = {
  enabled: boolean; // the whole blog on or off
  perPage: number; // posts per page on a profile's blog
  previewCount: number; // posts in a profile's "From the blog" section
};

export const BLOG_DEFAULTS: BlogSettings = { enabled: true, perPage: 6, previewCount: 3 };

const whole = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null;

/** The blog settings from site_settings.blog, with defaults for anything missing. */
export function parseBlogSettings(raw: unknown): BlogSettings {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled: o.enabled !== false,
    perPage: whole(o.perPage, 1, 24) ?? BLOG_DEFAULTS.perPage,
    previewCount: whole(o.previewCount, 1, 12) ?? BLOG_DEFAULTS.previewCount,
  };
}

/** True when the public can see the post now (the database applies the same rule). */
export function isLive(post: Pick<BlogPost, "status" | "publish_at">, now: number) {
  if (post.status === "published") return true;
  return post.status === "scheduled" && !!post.publish_at && Date.parse(post.publish_at) <= now;
}

/** The date shown as "Published": when it went live, or its scheduled time. */
export const publishedDate = (post: Pick<BlogPost, "published_at" | "publish_at" | "created_at">) =>
  post.published_at ?? post.publish_at ?? post.created_at;

/** Minutes to read, at about 220 words a minute (at least 1). */
export function readingMinutes(markdown: string) {
  const words = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/[#>*_`|[\]()-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** A heading's anchor id, e.g. "A simple follow-up schedule" -> "a-simple-follow-up-schedule". */
export function headingId(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[*_`]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "section"
  );
}

/** The post's H2 headings (for the table of contents), skipping code blocks. */
export function h2Headings(markdown: string) {
  const out: { id: string; text: string }[] = [];
  let inCode = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    const m = !inCode && /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      const text = m[1].replace(/[*_`]/g, "").trim();
      out.push({ id: headingId(text), text });
    }
  }
  return out;
}

/** Every Markdown image in the content: its alt text and address. */
export function markdownImages(markdown: string) {
  return [...markdown.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => ({
    alt: m[1].trim(),
    url: m[2],
  }));
}

/** "23 Nov 2026" (Manila time, so it doesn't change with the server). */
export const formatPostDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(iso));
