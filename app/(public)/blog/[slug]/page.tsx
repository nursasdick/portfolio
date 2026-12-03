import { ArrowRight, CalendarDays, Clock, MessageCircle, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import Image from "@/components/safe-image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BackToProfile,
  CopyLinkButton,
  PortfolioLink,
  type ProfileLinkTarget,
} from "@/components/public/blog/from-profile";
import { PostCard, toSummary } from "@/components/public/blog/post-card";
import { PostContent } from "@/components/public/blog/post-content";
import { whatsappLink } from "@/components/public/whatsapp-button";
import { formatPostDate, h2Headings, publishedDate, readingMinutes } from "@/lib/blog";
import {
  blogOnForProfile,
  getLivePosts,
  getPost,
  getProfile,
  getPublicProfiles,
  getSettings,
} from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

// One article at /blog/<slug>: its only (canonical) address, even when it
// shows on several profiles. Drafts and scheduled posts that aren't live yet
// aren't found (the database doesn't return them to the public site).

export async function generateStaticParams() {
  const posts = await getLivePosts();
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPost(slug), getSettings()]);
  if (!post) return {};
  const title = post.meta_title.trim() || post.title;
  const description = post.meta_description.trim() || post.excerpt;
  const url = `/blog/${post.slug}`;
  const images = post.cover_url ? [{ url: post.cover_url, alt: post.cover_alt }] : undefined;
  return {
    title: { absolute: `${title} | ${settings.name}` },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      siteName: settings.name,
      publishedTime: publishedDate(post),
      modifiedTime: post.updated_at,
      authors: [settings.name],
      ...(post.category && { section: post.category }),
      ...(post.tags.length > 0 && { tags: post.tags }),
      ...(images && { images }),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      ...(images && { images }),
    },
  };
}

const shareClass =
  "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold transition hover:border-primary hover:bg-primary-tint";

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [post, settings, profiles, defaultProfile, livePosts] = await Promise.all([
    getPost(slug),
    getSettings(),
    getPublicProfiles(),
    getProfile(),
    getLivePosts(),
  ]);
  if (!post) notFound();

  // Where "Back" and "See my portfolio" go: the profile in ?from=, if the post
  // shows there and its blog is on; else the main page
  const targets: ProfileLinkTarget[] = [];
  for (const p of profiles) {
    if ((post.show_for.length === 0 || post.show_for.includes(p.id)) && (await blogOnForProfile(p))) {
      targets.push({
        slug: p.slug,
        label: p.label,
        href: p.id === defaultProfile?.id ? "/" : `/for/${p.slug}`,
      });
    }
  }
  const fallback: ProfileLinkTarget = { slug: "", label: "my portfolio", href: "/" };

  const published = publishedDate(post);
  const updatedShown = formatPostDate(post.updated_at) !== formatPostDate(published);
  const minutes = readingMinutes(post.content);
  const toc = h2Headings(post.content);
  const related = livePosts
    .filter((p) => p.id !== post.id && post.category && p.category === post.category)
    .slice(0, 3);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const whatsapp = whatsappLink(settings.social_links, settings.name.split(" ")[0] || settings.name);
  const firstName = settings.name.split(" ")[0] || settings.name;

  // Structured data for Google (an article, its author and dates)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.meta_description.trim() || post.excerpt,
    ...(post.cover_url && { image: [post.cover_url] }),
    author: { "@type": "Person", name: settings.name, url: SITE_URL },
    datePublished: published,
    dateModified: post.updated_at,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    ...(post.category && { articleSection: post.category }),
    ...(post.tags.length > 0 && { keywords: post.tags.join(", ") }),
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <script
        type="application/ld+json"
        // "<" is escaped so the post's text can never end the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Suspense fallback={<span className="inline-block h-5" />}>
        <BackToProfile profiles={targets} fallback={fallback} />
      </Suspense>

      <header className="mt-8">
        {post.category && (
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase">
            {post.category}
          </p>
        )}
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-4 text-lg text-pretty text-muted">{post.excerpt}</p>}
        <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
          <span>By {settings.name}</span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden />
            Published <time dateTime={published}>{formatPostDate(published)}</time>
          </span>
          {updatedShown && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-4" aria-hidden />
              Updated <time dateTime={post.updated_at}>{formatPostDate(post.updated_at)}</time>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden />
            {minutes} min read
          </span>
        </p>
      </header>

      {post.cover_url && (
        <div className="relative mt-8 aspect-video overflow-hidden rounded-xl border border-border bg-primary-tint">
          {/* Resized when uploaded, so served as-is (no image optimization) */}
          <Image
            unoptimized
            priority
            src={post.cover_url}
            alt={post.cover_alt}
            fill
            sizes="(min-width: 896px) 848px, 100vw"
            className="object-cover"
          />
        </div>
      )}

      {/* Table of contents for longer posts (4 or more sections) */}
      {toc.length >= 4 && (
        <nav
          aria-labelledby="toc-title"
          className="mt-10 max-w-[68ch] rounded-xl border border-border bg-surface p-5"
        >
          <h2
            id="toc-title"
            className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-text uppercase"
          >
            In this article
          </h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
            {toc.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`} className="text-foreground hover:text-primary-dark hover:underline">
                  {h.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-10">
        <PostContent markdown={post.content} />
      </div>

      {/* Call to action */}
      <aside
        aria-labelledby="cta-title"
        className="mt-14 max-w-[68ch] rounded-xl border border-primary bg-primary-tint p-6 sm:p-8"
      >
        <h2 id="cta-title" className="text-2xl font-bold tracking-tight">
          Need help with this in your business?
        </h2>
        <p className="mt-2 text-lg">I&apos;m {firstName}, a virtual assistant. Your first hour is free.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/40"
            >
              <MessageCircle className="size-4" aria-hidden /> Message me on WhatsApp
            </a>
          )}
          <Suspense fallback={null}>
            <PortfolioLink
              profiles={targets}
              fallback={fallback}
              className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-3 font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:bg-surface"
            >
              See my portfolio <ArrowRight className="size-4" aria-hidden />
            </PortfolioLink>
          </Suspense>
        </div>
      </aside>

      {/* Plain share links (no tracking scripts) */}
      <section aria-labelledby="share-title" className="mt-10">
        <h2 id="share-title" className="text-sm font-semibold">
          Share this article
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={shareClass}
          >
            LinkedIn
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={shareClass}
          >
            Facebook
          </a>
          <CopyLinkButton url={url} className={shareClass} />
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-16">
          <h2 id="related-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Related posts
          </h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-3">
            {related.map((p) => (
              <li key={p.id}>
                <PostCard post={toSummary(p)} from={null} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
