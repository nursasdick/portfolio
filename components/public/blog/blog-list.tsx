"use client";

import { useState } from "react";
import { FeaturedPostCard, PostCard, type PostSummary } from "./post-card";

// A profile's blog: the featured post large at the top, the rest in a
// 2-column grid (1 on phones), category chips (only categories with posts),
// and "Load more" (posts per page from Admin > Blog).
export function BlogList({ posts, perPage, from }: { posts: PostSummary[]; perPage: number; from: string }) {
  const [category, setCategory] = useState<string | null>(null);
  const [shown, setShown] = useState(perPage);

  const categories = [...new Set(posts.map((p) => p.category).filter(Boolean))].sort();
  // The featured post: the newest one marked Featured, shown big on "All"
  const featured = category ? null : (posts.find((p) => p.featured) ?? null);
  const rest = posts.filter((p) => p !== featured && (!category || p.category === category));
  const visible = rest.slice(0, shown);

  const pick = (c: string | null) => {
    setCategory(c);
    setShown(perPage);
  };
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium transition ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border text-muted hover:border-primary hover:text-foreground"
    }`;

  return (
    <div>
      {categories.length > 1 && (
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => pick(null)}
            className={chip(!category)}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => pick(c)}
              className={chip(category === c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {featured && (
        <div className="mt-8">
          <FeaturedPostCard post={featured} from={from} />
        </div>
      )}

      {visible.length > 0 && (
        <>
          {featured && <h2 className="mt-14 text-2xl font-bold tracking-tight sm:text-3xl">More articles</h2>}
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {visible.map((post) => (
              <li key={post.id}>
                <PostCard post={post} from={from} headingLevel={featured ? 3 : 2} />
              </li>
            ))}
          </ul>
        </>
      )}

      {rest.length > shown && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + perPage)}
            className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-3 font-semibold text-primary-dark transition hover:-translate-y-0.5 hover:bg-primary-tint"
          >
            Load more ({rest.length - shown} more)
          </button>
        </div>
      )}
    </div>
  );
}
