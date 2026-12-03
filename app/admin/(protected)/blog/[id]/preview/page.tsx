import { notFound } from "next/navigation";
import { PostContent } from "@/components/public/blog/post-content";
import { UUID_PATTERN } from "@/lib/admin/slug";
import { requireAdmin } from "@/lib/auth";
import { type BlogPost, formatPostDate, h2Headings, isLive, publishedDate, readingMinutes } from "@/lib/blog";

// A private preview of any post (drafts and scheduled ones too), only for the
// admin. Like every admin page it's marked noindex (app/admin/layout.tsx).
export const metadata = { title: "Preview post", robots: { index: false, follow: false } };

const loadedAt = () => Date.now();

export default async function BlogPreviewPage({ params }: PageProps<"/admin/blog/[id]/preview">) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: post } = await supabase.from("blog_posts").select("*").eq("id", id).maybeSingle<BlogPost>();
  if (!post) notFound();
  const live = isLive(post, loadedAt());
  const toc = h2Headings(post.content);

  return (
    <article className="mx-auto max-w-4xl">
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        Preview ·{" "}
        {live
          ? "this post is live"
          : post.status === "scheduled"
            ? "scheduled, not live yet"
            : "draft, not public"}
      </p>
      {post.category && (
        <p className="mt-8 font-mono text-xs font-medium tracking-widest text-primary-dark uppercase">
          {post.category}
        </p>
      )}
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">{post.title}</h1>
      {post.excerpt && <p className="mt-4 text-lg text-muted">{post.excerpt}</p>}
      <p className="mt-4 text-sm text-muted">
        {formatPostDate(publishedDate(post))} · {readingMinutes(post.content)} min read
        {toc.length >= 4 ? ` · table of contents (${toc.length} sections)` : ""}
      </p>
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview; already resized at upload
        <img
          src={post.cover_url}
          alt={post.cover_alt}
          className="mt-8 aspect-video w-full rounded-2xl border border-border object-cover"
        />
      )}
      <div className="mt-10">
        <PostContent markdown={post.content} />
      </div>
    </article>
  );
}
