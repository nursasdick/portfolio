import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog";
import { Reveal } from "../reveal";
import { Section } from "../section";
import { PostCard, toSummary } from "./post-card";

// "From the blog" on a profile: its newest posts and a link to all of them.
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
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((post, i) => (
          <li key={post.id}>
            <Reveal delay={(i % 3) * 120} className="h-full">
              <PostCard post={toSummary(post)} from={profileSlug} />
            </Reveal>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex justify-center">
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
