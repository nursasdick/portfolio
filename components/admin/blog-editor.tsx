"use client";

import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Quote,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { type BlogPostInput, saveBlogPost } from "@/lib/admin/blog-actions";
import { slugify } from "@/lib/admin/slug";
import { type BlogStatus, formatPostDate, markdownImages, readingMinutes } from "@/lib/blog";
import { PostContent } from "../public/blog/post-content";
import { FileUpload } from "./file-upload";
import { resizeImage } from "./resize-image";
import { type ProfileOption, ShowForPicker } from "./show-for-picker";
import { useToast } from "./toast";
import { Card, Field, inputClass, primaryButtonClass, secondaryButtonClass } from "./ui";

// Admin > Blog > a post: write in Markdown with a live preview, add a cover and
// images (resized before upload), pick profiles, and publish, schedule or keep
// as a draft.

/** An ISO time as the value a datetime-local input wants (this computer's time zone). */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Counter({ value, aim }: { value: string; aim: number }) {
  const n = value.length;
  return (
    <span
      className={`text-xs ${n > aim ? "font-semibold text-amber-700 dark:text-amber-400" : "text-muted"}`}
    >
      {n} / {aim} characters{n > aim ? " (may be cut off in Google)" : ""}
    </span>
  );
}

const STATUSES: { value: BlogStatus; label: string; hint: string }[] = [
  { value: "draft", label: "Draft", hint: "Only you can see it." },
  { value: "published", label: "Published", hint: "Live on the site now." },
  { value: "scheduled", label: "Scheduled", hint: "Goes live at the time you pick." },
];

export function BlogEditor({
  initial,
  profiles,
  categories,
  meta,
}: {
  initial: BlogPostInput;
  profiles: ProfileOption[];
  categories: string[]; // categories already used, as suggestions
  meta: { publishedAt: string | null; updatedAt: string | null; liveUrl: string | null };
}) {
  const [form, setForm] = useState<BlogPostInput>(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [schedule, setSchedule] = useState(toLocalInput(initial.publish_at));
  const [imageAlt, setImageAlt] = useState("");
  const [showPreview, setShowPreview] = useState(true);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const set = <K extends keyof BlogPostInput>(key: K, value: BlogPostInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  /** Wraps the selected text (or inserts at the cursor) in the content box. */
  const insert = (before: string, after = "", placeholder = "") => {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const picked = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + picked + after + value.slice(e);
    set("content", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + picked.length);
    });
  };
  /** Puts a prefix at the start of the current line (headings, lists, quotes). */
  const linePrefix = (prefix: string) => {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: s, value } = el;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    set("content", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + prefix.length, s + prefix.length);
    });
  };

  const missingAlt = markdownImages(form.content).filter((i) => !i.alt).length;

  const save = () =>
    startTransition(async () => {
      const result = await saveBlogPost({
        ...form,
        tags: tagsText.split(","),
        publish_at: form.status === "scheduled" && schedule ? new Date(schedule).toISOString() : null,
      });
      toast(result.message, result.ok ? "success" : "error");
      if (result.ok && result.id) {
        if (!form.id) router.replace(`/admin/blog/${result.id}`);
        else router.refresh();
      }
    });

  const tool = "rounded-md p-1.5 text-muted transition hover:bg-primary-tint hover:text-foreground";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-6"
    >
      <Card className="space-y-5">
        <Field label="Title" htmlFor="b-title">
          <input
            id="b-title"
            required
            maxLength={160}
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title).slice(0, 100) }));
            }}
            className={inputClass}
          />
        </Field>
        <Field
          label="URL name"
          htmlFor="b-slug"
          hint="Changing it after publishing breaks links already shared."
        >
          <div className="mt-1.5 flex items-center rounded-lg border border-border bg-background focus-within:border-primary">
            <span className="pl-3 font-mono text-sm text-muted">/blog/</span>
            <input
              id="b-slug"
              required
              maxLength={100}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase());
              }}
              className="w-full min-w-0 bg-transparent py-2 pr-3 pl-0.5 font-mono text-sm focus:outline-none"
            />
          </div>
        </Field>
        <Field
          label="Excerpt"
          htmlFor="b-excerpt"
          hint="One or two sentences for the post's card and for Google."
        >
          <textarea
            id="b-excerpt"
            rows={2}
            maxLength={300}
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            className={`${inputClass} resize-y`}
          />
          <Counter value={form.excerpt} aim={160} />
        </Field>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Cover image</h2>
        <FileUpload
          bucket="blog"
          folder="covers"
          value={form.cover_url}
          transform={resizeImage}
          onChange={(url) => set("cover_url", url)}
        />
        {form.cover_url && (
          <Field
            label="Cover alt text (required)"
            htmlFor="b-cover-alt"
            hint="What the image shows, for screen readers and Google."
          >
            <input
              id="b-cover-alt"
              maxLength={200}
              value={form.cover_alt}
              onChange={(e) => set("cover_alt", e.target.value)}
              className={inputClass}
            />
          </Field>
        )}
        <p className="text-xs text-muted">
          JPG, PNG or WebP. Resized to 1600px wide and compressed before upload.
        </p>
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Content</h2>
          <span className="text-xs text-muted">
            Markdown · about {readingMinutes(form.content)} min read
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="ml-3 inline-flex items-center gap-1 font-semibold text-primary-dark"
            >
              <Eye className="size-3.5" aria-hidden /> {showPreview ? "Hide preview" : "Show preview"}
            </button>
          </span>
        </div>
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg border border-border p-1"
          role="toolbar"
          aria-label="Formatting"
        >
          <button
            type="button"
            className={tool}
            onClick={() => linePrefix("## ")}
            aria-label="Heading"
            title="Heading (H2)"
          >
            <Heading2 className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => linePrefix("### ")}
            aria-label="Subheading"
            title="Subheading (H3)"
          >
            <Heading3 className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => insert("**", "**", "bold text")}
            aria-label="Bold"
            title="Bold"
          >
            <Bold className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => insert("*", "*", "italic text")}
            aria-label="Italic"
            title="Italic"
          >
            <Italic className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => linePrefix("- ")}
            aria-label="Bullet list"
            title="Bullet list"
          >
            <List className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => linePrefix("1. ")}
            aria-label="Numbered list"
            title="Numbered list"
          >
            <ListOrdered className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => insert("[", "](https://)", "link text")}
            aria-label="Link"
            title="Link"
          >
            <Link2 className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={tool}
            onClick={() => linePrefix("> ")}
            aria-label="Quote"
            title="Quote"
          >
            <Quote className="size-4" aria-hidden />
          </button>
        </div>

        <div className={`grid gap-4 ${showPreview ? "xl:grid-cols-2" : ""}`}>
          <textarea
            ref={textRef}
            aria-label="Post content (Markdown)"
            rows={24}
            value={form.content}
            onChange={(e) => set("content", e.target.value)}
            className={`${inputClass} min-h-96 resize-y font-mono text-sm leading-relaxed`}
          />
          {showPreview && (
            <div className="max-h-[60rem] overflow-y-auto rounded-lg border border-border bg-background p-4">
              <p className="mb-3 font-mono text-xs tracking-widest text-muted uppercase">Preview</p>
              <PostContent markdown={form.content || "*Start writing to see the preview.*"} />
            </div>
          )}
        </div>

        {/* An image inside the post: write its alt text first, then upload */}
        <div className="rounded-lg border border-dashed border-border p-3">
          <p className="text-sm font-semibold">Add an image to the post</p>
          <p className="text-xs text-muted">
            Put the cursor where the image should go, describe it (alt text, required), then upload.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <input
              aria-label="Image alt text"
              placeholder="What the image shows"
              maxLength={200}
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              className={`${inputClass} mt-0 max-w-sm`}
            />
            <FileUpload
              bucket="blog"
              folder="posts"
              value={null}
              label="Upload image"
              transform={resizeImage}
              onChange={(url) => {
                if (!url) return;
                insert(`\n\n![${imageAlt.replace(/[[\]]/g, "")}](${url})\n\n`);
                setImageAlt("");
              }}
            />
          </div>
          {missingAlt > 0 && (
            <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
              {missingAlt} image(s) have no alt text: write it between the brackets, e.g. ![What it
              shows](...).
            </p>
          )}
        </div>
      </Card>

      <Card className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="b-category" hint="One per post, e.g. Invoicing & Payments.">
            <input
              id="b-category"
              list="b-categories"
              maxLength={60}
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className={inputClass}
            />
            <datalist id="b-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Tags (optional)" htmlFor="b-tags" hint="Separated by commas.">
            <input
              id="b-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        <ShowForPicker profiles={profiles} value={form.show_for} onChange={(ids) => set("show_for", ids)} />
        <p className="-mt-3 text-xs text-muted">
          A post only appears on profiles whose blog is on (Admin &gt; Profiles &gt; &quot;From the blog&quot;
          section).
        </p>
      </Card>

      <Card className="space-y-5">
        <fieldset>
          <legend className="text-sm font-semibold">Status</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {STATUSES.map((s) => (
              <label
                key={s.value}
                className={`cursor-pointer rounded-xl border p-3 text-sm transition ${form.status === s.value ? "border-primary bg-primary-tint" : "border-border"}`}
              >
                <input
                  type="radio"
                  name="b-status"
                  className="sr-only"
                  checked={form.status === s.value}
                  onChange={() => set("status", s.value)}
                />
                <span className="font-semibold">{s.label}</span>
                <span className="mt-0.5 block text-xs text-muted">{s.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {form.status === "scheduled" && (
          <Field
            label="Goes live on"
            htmlFor="b-schedule"
            hint="Your computer's time zone. It appears within about 10 minutes of this time."
          >
            <input
              id="b-schedule"
              type="datetime-local"
              required
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className={`${inputClass} max-w-xs`}
            />
          </Field>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => set("featured", e.target.checked)}
            className="size-4 accent-primary"
          />
          Featured: shown big at the top of the blog
        </label>
        <p className="text-xs text-muted">
          {meta.publishedAt ? `Published ${formatPostDate(meta.publishedAt)}` : "Not published yet"}
          {meta.updatedAt ? ` · Last updated ${formatPostDate(meta.updatedAt)}` : ""}
        </p>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">Search engines (optional)</h2>
        <Field label="Meta title" htmlFor="b-meta-title" hint="Empty = the post's title.">
          <input
            id="b-meta-title"
            maxLength={120}
            value={form.meta_title}
            placeholder={form.title}
            onChange={(e) => set("meta_title", e.target.value)}
            className={inputClass}
          />
          <Counter value={form.meta_title || form.title} aim={60} />
        </Field>
        <Field label="Meta description" htmlFor="b-meta-desc" hint="Empty = the excerpt.">
          <textarea
            id="b-meta-desc"
            rows={2}
            maxLength={300}
            value={form.meta_description}
            placeholder={form.excerpt}
            onChange={(e) => set("meta_description", e.target.value)}
            className={`${inputClass} resize-y`}
          />
          <Counter value={form.meta_description || form.excerpt} aim={155} />
        </Field>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href="/admin/blog" className={secondaryButtonClass}>
          Back to posts
        </Link>
        {form.id && (
          <a
            href={`/admin/blog/${form.id}/preview`}
            target="_blank"
            rel="noopener noreferrer"
            className={secondaryButtonClass}
          >
            Preview
          </a>
        )}
        {meta.liveUrl && (
          <a href={meta.liveUrl} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
            View live
          </a>
        )}
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {form.status === "published"
            ? "Save & publish"
            : form.status === "scheduled"
              ? "Save & schedule"
              : "Save draft"}
        </button>
      </div>
    </form>
  );
}
