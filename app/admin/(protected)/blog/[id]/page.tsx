import { notFound } from "next/navigation";
import { BlogEditor } from "@/components/admin/blog-editor";
import type { ProfileOption } from "@/components/admin/show-for-picker";
import { PageHeader } from "@/components/admin/ui";
import type { BlogPostInput } from "@/lib/admin/blog-actions";
import { UUID_PATTERN } from "@/lib/admin/slug";
import { requireAdmin } from "@/lib/auth";
import { type BlogPost, isLive, publishedDate } from "@/lib/blog";

export const metadata = { title: "Edit post" };

const EMPTY: BlogPostInput = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_url: null,
  cover_alt: "",
  category: "",
  tags: [],
  show_for: [],
  status: "draft",
  publish_at: null,
  featured: false,
  meta_title: "",
  meta_description: "",
};

const loadedAt = () => Date.now();

// /admin/blog/new: a new post. /admin/blog/<id>: edit one.
export default async function BlogPostEditPage({ params }: PageProps<"/admin/blog/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const isNew = id === "new";
  if (!isNew && !UUID_PATTERN.test(id)) notFound();

  const [post, profiles, categoriesRows] = await Promise.all([
    isNew ? null : supabase.from("blog_posts").select("*").eq("id", id).maybeSingle<BlogPost>(),
    supabase.from("focus_profiles").select("id, label, status").order("sort_order"),
    supabase.from("blog_posts").select("category"),
  ]);
  if (!isNew && !post?.data) notFound();
  const p = post?.data ?? null;
  const categories = [
    ...new Set(
      ((categoriesRows.data ?? []) as { category: string }[]).map((r) => r.category).filter(Boolean),
    ),
  ].sort();

  const initial: BlogPostInput = p
    ? {
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        cover_url: p.cover_url,
        cover_alt: p.cover_alt,
        category: p.category,
        tags: p.tags,
        show_for: p.show_for,
        status: p.status,
        publish_at: p.publish_at,
        featured: p.featured,
        meta_title: p.meta_title,
        meta_description: p.meta_description,
      }
    : EMPTY;

  return (
    <>
      <PageHeader
        title={p ? `Edit: ${p.title}` : "New post"}
        description="Write in Markdown. The preview shows how it will look on the site."
      />
      <BlogEditor
        key={p?.updated_at ?? "new"}
        initial={initial}
        profiles={(profiles.data ?? []) as ProfileOption[]}
        categories={categories}
        meta={{
          publishedAt: p && isLive(p, loadedAt()) ? publishedDate(p) : null,
          updatedAt: p?.updated_at ?? null,
          liveUrl: p && isLive(p, loadedAt()) ? `/blog/${p.slug}` : null,
        }}
      />
    </>
  );
}
