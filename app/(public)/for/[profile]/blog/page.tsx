import { SectionEyebrow } from "@/components/public/section";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogList } from "@/components/public/blog/blog-list";
import { toSummary } from "@/components/public/blog/post-card";
import {
  blogOnForProfile,
  getBlogSettings,
  getProfile,
  getProfilePosts,
  getPublicProfiles,
  getSettings,
} from "@/lib/content";

// A profile's blog, e.g. /for/general-va/blog: its own page, with a link
// back to the profile. Not found when the blog is off for
// this profile, or it has no live posts (never an empty blog).

export async function generateStaticParams() {
  const profiles = await getPublicProfiles();
  const on = [];
  for (const p of profiles) if ((await getProfilePosts(p)).length > 0) on.push({ profile: p.slug });
  return on.length > 0 ? on : [{ profile: "__none__" }];
}

async function load(slug: string) {
  const [profile, defaultProfile] = await Promise.all([getProfile(slug), getProfile()]);
  if (!profile || !(await blogOnForProfile(profile))) return null;
  const posts = await getProfilePosts(profile);
  if (posts.length === 0) return null;
  return { profile, posts, profileHref: profile.id === defaultProfile?.id ? "/" : `/for/${profile.slug}` };
}

export async function generateMetadata({ params }: PageProps<"/for/[profile]/blog">): Promise<Metadata> {
  const { profile: slug } = await params;
  const [data, settings] = await Promise.all([load(slug), getSettings()]);
  if (!data) return {};
  const title = `Blog | ${settings.name}, ${data.profile.label}`;
  const description = `Practical articles from ${settings.name}, ${data.profile.label}: ${data.posts
    .slice(0, 3)
    .map((p) => p.title)
    .join("; ")}.`.slice(0, 300);
  const url = `/for/${data.profile.slug}/blog`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, siteName: settings.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProfileBlogPage({ params }: PageProps<"/for/[profile]/blog">) {
  const { profile: slug } = await params;
  const [data, blog, settings] = await Promise.all([load(slug), getBlogSettings(), getSettings()]);
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href={data.profileHref}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary-dark hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back to {data.profile.label}
      </Link>
      <SectionEyebrow className="mt-8">Blog</SectionEyebrow>
      <h1 className="mt-2 text-4xl font-bold tracking-tight text-balance sm:text-5xl">From the blog</h1>
      <p className="mt-4 max-w-2xl text-lg text-pretty text-muted">
        Practical articles by {settings.name}, {data.profile.label}.
      </p>

      <div className="mt-10">
        <BlogList posts={data.posts.map(toSummary)} perPage={blog.perPage} from={data.profile.slug} />
      </div>
    </div>
  );
}
