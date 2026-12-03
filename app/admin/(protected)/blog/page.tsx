import { BlogPostList, BlogSettingsForm } from "@/components/admin/blog-admin";
import type { ProfileOption } from "@/components/admin/show-for-picker";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { type BlogPost, parseBlogSettings } from "@/lib/blog";

export const metadata = { title: "Blog" };

// When the page was loaded (decides whether a scheduled post shows as live)
const loadedAt = () => Date.now();

export default async function BlogAdminPage() {
  const { supabase } = await requireAdmin();
  const [posts, profiles, settings] = await Promise.all([
    supabase
      .from("blog_posts")
      .select("id, title, slug, status, publish_at, show_for, updated_at, featured")
      .order("updated_at", { ascending: false }),
    supabase.from("focus_profiles").select("id, label, status").order("sort_order"),
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  const setupNeeded = !!posts.error;

  return (
    <>
      <PageHeader
        title="Blog"
        description="Write articles for your profiles. Drafts and scheduled posts stay private until they go live."
      />
      {setupNeeded ? (
        <Card>
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
            One-time setup needed: run <code className="font-mono">supabase/migrations/0025_blog.sql</code> in
            the Supabase SQL Editor, then refresh this page.
          </p>
        </Card>
      ) : (
        <div className="space-y-8">
          <BlogSettingsForm initial={parseBlogSettings((settings.data as { blog?: unknown } | null)?.blog)} />
          <BlogPostList
            posts={
              (posts.data ?? []) as Pick<
                BlogPost,
                "id" | "title" | "slug" | "status" | "publish_at" | "show_for" | "updated_at" | "featured"
              >[]
            }
            profiles={(profiles.data ?? []) as ProfileOption[]}
            now={loadedAt()}
          />
        </div>
      )}
    </>
  );
}
