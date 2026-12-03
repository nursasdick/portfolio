import type { MetadataRoute } from "next";
import {
  getLivePosts,
  getProfile,
  getProfilePosts,
  getProjectSlugs,
  getPublicProfiles,
  getSampleSlugs,
} from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

// /sitemap.xml: the list of public pages, so search engines find them all.
// Hidden profiles, projects, and samples are left out automatically. Blog:
// only live posts (never drafts or scheduled ones), and only the blog pages of
// profiles whose blog is on and has posts. lastmod = the post's "Last updated".

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profiles, defaultProfile, projectSlugs, sampleSlugs, posts] = await Promise.all([
    getPublicProfiles(),
    getProfile(),
    getProjectSlugs(),
    getSampleSlugs(),
    getLivePosts(),
  ]);
  const blogPages = [];
  for (const p of profiles) {
    const profilePosts = await getProfilePosts(p);
    if (profilePosts.length === 0) continue;
    const newest = profilePosts.reduce((a, b) => (a.updated_at > b.updated_at ? a : b));
    blogPages.push({ url: `${SITE_URL}/for/${p.slug}/blog`, lastModified: newest.updated_at, priority: 0.6 });
  }

  return [
    { url: `${SITE_URL}/`, priority: 1 },
    // The default profile is already "/", so it isn't listed twice
    ...profiles
      .filter((p) => p.id !== defaultProfile?.id)
      .map((p) => ({ url: `${SITE_URL}/for/${p.slug}`, priority: 0.8 })),
    ...projectSlugs.map((slug) => ({ url: `${SITE_URL}/projects/${slug}`, priority: 0.6 })),
    ...sampleSlugs.map((slug) => ({ url: `${SITE_URL}/samples/${slug}`, priority: 0.6 })),
    ...blogPages,
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.updated_at,
      priority: 0.6,
    })),
  ];
}
