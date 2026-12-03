"use client";

import { Eye, LoaderCircle, Pencil, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteBlogPost, saveBlogSettings } from "@/lib/admin/blog-actions";
import { type BlogPost, type BlogSettings, formatPostDate, isLive } from "@/lib/blog";
import { Toggle } from "./toggle";
import { ConfirmButton } from "./confirm-button";
import { useAction } from "./row-controls";
import type { ProfileOption } from "./show-for-picker";
import { useToast } from "./toast";
import { Card, Field, iconButtonClass, inputClass, primaryButtonClass } from "./ui";

// Admin > Blog: the blog's settings and the list of posts.

export function BlogSettingsForm({ initial }: { initial: BlogSettings }) {
  const [form, setForm] = useState(initial);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const result = await saveBlogSettings(form);
            toast(result.message, result.ok ? "success" : "error");
          });
        }}
        className="space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Blog settings</h2>
            <p className="mt-1 text-sm text-muted">
              Off: no blog links, sections or pages anywhere on the site (blog addresses show &quot;not
              found&quot;). Each profile also has its own switch: the &quot;From the blog&quot; section in
              Admin &gt; Profiles.
            </p>
          </div>
          <Toggle
            label="Blog on"
            checked={form.enabled}
            saving={false}
            strong
            onChange={() => setForm({ ...form, enabled: !form.enabled })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Posts per page"
            htmlFor="blog-per-page"
            hint="On a profile's blog page, before Load more."
          >
            <input
              id="blog-per-page"
              type="number"
              min={1}
              max={24}
              required
              value={form.perPage}
              onChange={(e) => setForm({ ...form, perPage: Number(e.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Posts in the profile preview"
            htmlFor="blog-preview"
            hint='The "From the blog" section.'
          >
            <input
              id="blog-preview"
              type="number"
              min={1}
              max={12}
              required
              value={form.previewCount}
              onChange={(e) => setForm({ ...form, previewCount: Number(e.target.value) })}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            Save blog settings
          </button>
        </div>
      </form>
    </Card>
  );
}

type Row = Pick<
  BlogPost,
  "id" | "title" | "slug" | "status" | "publish_at" | "show_for" | "updated_at" | "featured"
>;

function StatusBadge({ post, now }: { post: Row; now: number }) {
  const scheduledLive = post.status === "scheduled" && isLive(post, now);
  const [text, style] =
    post.status === "published" || scheduledLive
      ? [
          "Published",
          "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
        ]
      : post.status === "scheduled"
        ? [
            `Scheduled · ${post.publish_at ? new Date(post.publish_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "no time"}`,
            "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200",
          ]
        : [
            "Draft",
            "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500 dark:bg-slate-700 dark:text-slate-100",
          ];
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {text}
    </span>
  );
}

export function BlogPostList({
  posts,
  profiles,
  now,
}: {
  posts: Row[];
  profiles: ProfileOption[];
  now: number;
}) {
  const { run, pending } = useAction();
  const profileNames = (ids: string[]) =>
    ids.length === 0
      ? "All profiles"
      : ids.map((id) => profiles.find((p) => p.id === id)?.label ?? "?").join(", ");

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Posts</h2>
        <Link href="/admin/blog/new" className={primaryButtonClass}>
          <Plus className="size-4" aria-hidden /> New post
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          No posts yet. Click &quot;New post&quot; to write your first one.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {p.title}
                  {p.featured && <Star className="size-4 text-amber-500" aria-label="Featured" />}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  <StatusBadge post={p} now={now} />
                  <span>{profileNames(p.show_for)}</span>
                  <span>Last updated {formatPostDate(p.updated_at)}</span>
                </p>
              </div>
              <div className="flex items-center">
                <a
                  href={`/admin/blog/${p.id}/preview`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preview ${p.title}`}
                  className={iconButtonClass}
                >
                  <Eye className="size-4" aria-hidden />
                </a>
                <Link href={`/admin/blog/${p.id}`} aria-label={`Edit ${p.title}`} className={iconButtonClass}>
                  <Pencil className="size-4" aria-hidden />
                </Link>
                <ConfirmButton
                  title={`Delete "${p.title}"?`}
                  description="The post and its images are deleted for good. Tip: switch it to Draft instead if you might need it again."
                  onConfirm={() => run(() => deleteBlogPost(p.id))}
                  disabled={pending}
                  className={iconButtonClass}
                >
                  <Trash2 className="size-4" aria-label={`Delete ${p.title}`} />
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
