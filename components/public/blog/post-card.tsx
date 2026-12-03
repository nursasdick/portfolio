import { CalendarDays, Clock, Newspaper } from "lucide-react";
import Image from "@/components/safe-image";
import Link from "next/link";
import { type BlogPost, formatPostDate, publishedDate, readingMinutes } from "@/lib/blog";

// A blog post card: cover, category, title, excerpt, date and reading time.
// `from` is the profile the visitor is on, so the article's back link returns
// there. Covers were resized when uploaded, so they skip image optimization.

export type PostSummary = Pick<
  BlogPost,
  "id" | "slug" | "title" | "excerpt" | "cover_url" | "cover_alt" | "category" | "featured"
> & { date: string; minutes: number };

/** Just what a card needs (kept small: the blog list sends these to the browser). */
export const toSummary = (p: BlogPost): PostSummary => ({
  id: p.id,
  slug: p.slug,
  title: p.title,
  excerpt: p.excerpt,
  cover_url: p.cover_url,
  cover_alt: p.cover_alt,
  category: p.category,
  featured: p.featured,
  date: publishedDate(p),
  minutes: readingMinutes(p.content),
});

export const postHref = (slug: string, from: string | null) =>
  `/blog/${slug}${from ? `?from=${encodeURIComponent(from)}` : ""}`;

function Cover({ post, className, sizes }: { post: PostSummary; className: string; sizes: string }) {
  return post.cover_url ? (
    <div className={`relative overflow-hidden bg-primary-tint ${className}`}>
      <Image
        unoptimized
        src={post.cover_url}
        alt={post.cover_alt}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>
  ) : (
    <div className={`flex items-center justify-center bg-primary-tint text-primary-dark ${className}`}>
      <Newspaper className="size-12 stroke-[1.5]" aria-hidden />
    </div>
  );
}

function Meta({ post }: { post: PostSummary }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-4" aria-hidden />
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-4" aria-hidden />
        {post.minutes} min read
      </span>
    </p>
  );
}

const cardClass =
  "group flex h-full overflow-hidden rounded-xl border border-border bg-surface transition hover:-translate-y-1 hover:border-primary hover:shadow-lg hover:shadow-primary/10";

export function PostCard({
  post,
  from,
  headingLevel = 3,
  large = false,
}: {
  post: PostSummary;
  from: string | null;
  headingLevel?: 2 | 3;
  large?: boolean; // bigger title and text (the lead post on a homepage)
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link href={postHref(post.slug, from)} className={`${cardClass} flex-col`}>
      <Cover post={post} className="aspect-video" sizes="(min-width: 768px) 50vw, 100vw" />
      <div className="flex flex-1 flex-col p-5">
        {post.category && (
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase">
            {post.category}
          </p>
        )}
        <H
          className={`mt-2 font-semibold text-balance ${large ? "text-2xl font-bold sm:text-[1.75rem] sm:leading-snug" : "text-lg"}`}
        >
          {post.title}
        </H>
        {post.excerpt && (
          <p className={`mt-2 text-muted ${large ? "leading-relaxed" : "text-sm"}`}>{post.excerpt}</p>
        )}
        <div className="mt-auto pt-4">
          <Meta post={post} />
        </div>
      </div>
    </Link>
  );
}

/** The featured post: large, image on one side and text on the other (stacked on phones). */
export function FeaturedPostCard({ post, from }: { post: PostSummary; from: string | null }) {
  return (
    <Link href={postHref(post.slug, from)} className={`${cardClass} flex-col md:flex-row`}>
      <Cover
        post={post}
        className="aspect-video md:aspect-auto md:min-h-80 md:w-1/2"
        sizes="(min-width: 768px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col justify-center p-6 sm:p-8 md:w-1/2">
        <p className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase">
          Featured{post.category ? ` · ${post.category}` : ""}
        </p>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{post.title}</h2>
        {post.excerpt && <p className="mt-3 text-muted">{post.excerpt}</p>}
        <div className="mt-5">
          <Meta post={post} />
        </div>
        <span className="mt-6 text-sm font-semibold text-primary-dark">Read the article →</span>
      </div>
    </Link>
  );
}

/** A compact row for a list beside a big card: small cover, category, title, date. */
export function PostRow({ post, from }: { post: PostSummary; from: string | null }) {
  return (
    <Link href={postHref(post.slug, from)} className="group flex items-start gap-4 py-5">
      <Cover post={post} className="aspect-4/3 w-28 shrink-0 rounded-lg sm:w-32" sizes="128px" />
      <div className="min-w-0">
        {post.category && (
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase">
            {post.category}
          </p>
        )}
        <h3 className="mt-1 font-bold text-balance underline-offset-4 group-hover:underline">{post.title}</h3>
        <div className="mt-2">
          <Meta post={post} />
        </div>
      </div>
    </Link>
  );
}
