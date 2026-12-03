import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog";
import { Reveal } from "../reveal";
import { Section } from "../section";
import { PostCard, PostRow, toSummary } from "./post-card";

// "From the blog" on a profile, magazine style: the newest post as a big card
// on the left, the next ones as a short list on the right, then a link to all.
// Not shown when the profile has no live posts (see getHomeSections).
export function BlogPreview({
  posts,
  count,
  profileSlug,
  tinted,
}: {
  posts: BlogPost[];
  count: number;
  profileSlug: string;
  tinted: boolean;
}) {
  if (posts.length === 0) return null;
  const shown = posts.slice(0, count);
  return (
    <Section id="blog" eyebrow="Blog" title="From the blog" tinted={tinted}>
      <div
        className={`grid gap-8 ${shown.length > 1 ? "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12" : "max-w-xl"}`}
      >
        <Reveal className="h-full">
          <PostCard post={toSummary(shown[0])} from={profileSlug} large />
        </Reveal>
        {shown.length > 1 && (
          <Reveal delay={120}>
            <ul className="divide-y divide-border border-y border-border">
              {shown.slice(1).map((post) => (
                <li key={post.id}>
                  <PostRow post={toSummary(post)} from={profileSlug} />
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </div>
      <div className="mt-10">
        <Link
          href={`/for/${profileSlug}/blog`}
          className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-3 font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:bg-primary-tint"
        >
          View all posts <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Section>
  );
}
