"use server";

import { requireAdmin } from "@/lib/auth";
import { type BlogSettings, type BlogStatus, markdownImages, parseBlogSettings } from "@/lib/blog";
import {
  type ActionResult,
  contentChanged,
  dbError,
  fail,
  isOwnFileUrl,
  ok,
  removeFile,
  SLUG_PATTERN,
  slugify,
  UUID_PATTERN,
} from "./shared";

// Admin > Blog: settings, and adding, changing and deleting posts. Every
// check here runs on the server (the browser's checks are only for comfort),
// and the database only lets the logged-in admin write.

const SETUP = "The blog needs a one-time setup. Run supabase/migrations/0025_blog.sql first.";
const missingTable = (code?: string) => code === "42P01" || code === "PGRST205" || code === "PGRST204";

export async function saveBlogSettings(input: BlogSettings): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const clean = parseBlogSettings(input);
  const { error } = await supabase.from("site_settings").update({ blog: clean }).eq("id", 1);
  if (missingTable(error?.code)) return fail(SETUP);
  if (error) return dbError("save the blog settings", error);
  contentChanged();
  return ok(
    clean.enabled
      ? "Blog settings saved."
      : "Saved. The blog is off: no blog links or pages show on the site.",
  );
}

export type BlogPostInput = {
  id?: string; // missing = new post
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  cover_alt: string;
  category: string;
  tags: string[];
  show_for: string[];
  status: BlogStatus;
  publish_at: string | null; // ISO time, for scheduled posts
  featured: boolean;
  meta_title: string;
  meta_description: string;
};

/** Images in the post's content that are stored in our "blog" bucket. */
const ownImages = (markdown: string) =>
  markdownImages(markdown)
    .map((i) => i.url)
    .filter((url) => isOwnFileUrl(url, "blog"));

export async function saveBlogPost(input: BlogPostInput): Promise<ActionResult & { id?: string }> {
  const { supabase } = await requireAdmin();

  const title = input.title.trim();
  const slug = (input.slug.trim() || slugify(title)).slice(0, 100);
  const excerpt = input.excerpt.trim();
  const content = input.content.replace(/\r\n/g, "\n");
  const category = input.category.trim();
  const tags = [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
  const coverAlt = input.cover_alt.trim();

  if (input.id && !UUID_PATTERN.test(input.id)) return fail("Invalid request.");
  if (!title || title.length > 160) return fail("Title is required (160 characters max).");
  if (!SLUG_PATTERN.test(slug)) return fail("URL name can only use lowercase letters, numbers and dashes.");
  if (excerpt.length > 300) return fail("Excerpt is too long (300 max).");
  if (content.length > 100_000) return fail("The post is too long.");
  if (category.length > 60) return fail("Category is too long (60 max).");
  if (tags.some((t) => t.length > 40)) return fail("Each tag can be up to 40 characters.");
  if (input.meta_title.length > 120 || input.meta_description.length > 300)
    return fail("SEO text is too long.");
  if (!["draft", "published", "scheduled"].includes(input.status)) return fail("Invalid status.");
  if (input.show_for.length > 30 || !input.show_for.every((id) => UUID_PATTERN.test(id))) {
    return fail("Invalid profiles.");
  }

  // Images: only our own uploads, and every one needs alt text
  if (input.cover_url && !isOwnFileUrl(input.cover_url, "blog"))
    return fail("The cover image must be uploaded here.");
  if (input.cover_url && !coverAlt) return fail("Add alt text for the cover image (what it shows).");
  if (coverAlt.length > 200) return fail("Cover alt text is too long (200 max).");
  const missingAlt = markdownImages(content).filter((i) => !i.alt);
  if (missingAlt.length > 0) {
    return fail(
      `Every image in the post needs alt text: write it between the brackets, e.g. ![What the image shows](...). ${missingAlt.length} image(s) have none.`,
    );
  }

  // Scheduled posts need a time; published ones go live now
  let publishAt: string | null = null;
  if (input.status === "scheduled") {
    const t = input.publish_at ? Date.parse(input.publish_at) : NaN;
    if (Number.isNaN(t)) return fail("Pick the date and time this post should go live.");
    publishAt = new Date(t).toISOString();
  }

  // Slug must be unique
  const { data: clash, error: clashError } = await supabase
    .from("blog_posts")
    .select("id")
    .eq("slug", slug)
    .neq("id", input.id ?? "00000000-0000-0000-0000-000000000000")
    .maybeSingle();
  if (missingTable(clashError?.code)) return fail(SETUP);
  if (clash) return fail(`Another post already uses the address /blog/${slug}.`);

  const before = input.id
    ? (
        await supabase
          .from("blog_posts")
          .select("cover_url, content, published_at, status")
          .eq("id", input.id)
          .maybeSingle<{
            cover_url: string | null;
            content: string;
            published_at: string | null;
            status: BlogStatus;
          }>()
      ).data
    : null;
  if (input.id && !before) return fail("That post no longer exists.");

  const now = new Date().toISOString();
  const values = {
    title,
    slug,
    excerpt,
    content,
    cover_url: input.cover_url,
    cover_alt: input.cover_url ? coverAlt : "",
    category,
    tags,
    show_for: [...new Set(input.show_for)],
    status: input.status,
    publish_at: publishAt,
    // Set the first time it's published (kept on later edits); a scheduled post
    // shows its scheduled time until then
    published_at: input.status === "published" ? (before?.published_at ?? now) : null,
    featured: Boolean(input.featured),
    meta_title: input.meta_title.trim(),
    meta_description: input.meta_description.trim(),
    updated_at: now,
  };

  let id = input.id;
  if (input.id) {
    const { error } = await supabase.from("blog_posts").update(values).eq("id", input.id);
    if (error) return dbError("save the post", error);
  } else {
    const { data, error } = await supabase.from("blog_posts").insert(values).select("id").single();
    if (missingTable(error?.code)) return fail(SETUP);
    if (error) return dbError("add the post", error);
    id = data.id as string;
  }

  // Tidy storage: a replaced cover, and images taken out of the post
  if (before) {
    if (before.cover_url && before.cover_url !== input.cover_url)
      await removeFile(supabase, before.cover_url, "blog");
    const still = new Set(ownImages(content));
    for (const url of ownImages(before.content)) if (!still.has(url)) await removeFile(supabase, url, "blog");
  }

  contentChanged();
  const message =
    input.status === "published"
      ? "Post saved and published."
      : input.status === "scheduled"
        ? "Post saved and scheduled."
        : "Draft saved.";
  return { ...ok(message), id };
}

export async function deleteBlogPost(id: string): Promise<ActionResult> {
  if (!UUID_PATTERN.test(id)) return fail("Invalid request.");
  const { supabase } = await requireAdmin();
  const { data: post } = await supabase
    .from("blog_posts")
    .select("cover_url, content")
    .eq("id", id)
    .maybeSingle<{ cover_url: string | null; content: string }>();
  const { error } = await supabase.from("blog_posts").delete().eq("id", id);
  if (error) return dbError("delete the post", error);
  // Its images go too
  if (post?.cover_url) await removeFile(supabase, post.cover_url, "blog");
  for (const url of ownImages(post?.content ?? "")) await removeFile(supabase, url, "blog");
  contentChanged();
  return ok("Post deleted.");
}
