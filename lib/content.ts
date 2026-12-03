import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import type {
  Certificate,
  Experience,
  Education,
  Faq,
  FocusProfile,
  Project,
  SectionKey,
  Service,
  ServiceCategory,
  SiteSettings,
  Skill,
  Status,
  Testimonial,
  WorkSample,
} from "./types";
import { completeSectionOrder, settingsForProfile } from "./types";
import { type BlogPost, parseBlogSettings, publishedDate } from "./blog";

// Functions the pages call to get their content.
//
// All public content is loaded in one go and cached (it's small). Every admin
// save in Phase 5 calls updateTag(CONTENT_TAG), which clears this cache so the
// change shows up on the very next page load. As a safety net, the cache also
// refreshes on its own about once an hour (e.g. after edits in the Supabase dashboard).
export const CONTENT_TAG = "content";

async function loadContent() {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  // Row Level Security already hides `hidden` rows from visitors.
  const [settings, profiles, categories, services, projects, experience, skills, testimonials] =
    await Promise.all([
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("focus_profiles").select("*").order("sort_order"),
      supabase.from("service_categories").select("*").order("sort_order"),
      supabase.from("services").select("*").order("sort_order"),
      supabase.from("projects").select("*").order("sort_order"),
      supabase.from("experience").select("*").order("sort_order"),
      supabase.from("skills").select("*").order("sort_order"),
      supabase.from("testimonials").select("*").order("sort_order"),
    ]);
  const [certificates, faqs, samples, education] = await Promise.all([
    loadAddedLater<Certificate>(supabase, "certificates"),
    loadAddedLater<Faq>(supabase, "faqs"),
    loadAddedLater<WorkSample>(supabase, "work_samples"),
    loadAddedLater<Education>(supabase, "education"),
  ]);

  const firstError = [
    settings,
    profiles,
    categories,
    services,
    projects,
    experience,
    skills,
    testimonials,
  ].find((result) => result.error)?.error;
  if (firstError) {
    throw new Error(`Couldn't load content from Supabase: ${firstError.message}`);
  }
  if (!settings.data) {
    throw new Error("No site settings found. Run supabase/seed.sql in the Supabase SQL Editor.");
  }

  return {
    settings: settings.data as SiteSettings,
    profiles: (profiles.data ?? []) as FocusProfile[],
    categories: (categories.data ?? []) as ServiceCategory[],
    services: (services.data ?? []) as Service[],
    projects: (projects.data ?? []) as Project[],
    experience: (experience.data ?? []) as Experience[],
    skills: (skills.data ?? []) as Skill[],
    testimonials: (testimonials.data ?? []) as Testimonial[],
    certificates,
    faqs,
    samples,
    education,
  };
}

// Tables added after launch (certificates: migration 0002, faqs: 0009, work_samples: 0010,
// education: 0012).
// If that SQL hasn't been run yet, show nothing instead of breaking the site.
async function loadAddedLater<T>(supabase: ReturnType<typeof createPublicClient>, table: string) {
  const { data, error } = await supabase.from(table).select("*").order("sort_order");
  if (error) {
    const missingTable = error.code === "42P01" || error.code === "PGRST205";
    if (missingTable) return [];
    throw new Error(`Couldn't load ${table} from Supabase: ${error.message}`);
  }
  return (data ?? []) as T[];
}

const isPublic = (item: { status: Status }) => item.status !== "hidden";

// Empty show_for means "show on every profile".
const isForProfile = (item: { show_for: string[] }, profileId: string) =>
  item.show_for.length === 0 || item.show_for.includes(profileId);

export async function getSettings() {
  return (await loadContent()).settings;
}

export async function getPublicProfiles() {
  return (await loadContent()).profiles.filter(isPublic);
}

/** The profile for a URL slug, or the default profile when no slug is given. */
export async function getProfile(slug?: string): Promise<FocusProfile | null> {
  const { settings } = await loadContent();
  const profiles = await getPublicProfiles();
  if (!slug) {
    // Falls back to the first profile if the default was hidden or deleted
    return profiles.find((p) => p.id === settings.default_profile_id) ?? profiles[0] ?? null;
  }
  return profiles.find((p) => p.slug === slug) ?? null;
}

/** Everything the homepage needs, tailored to one profile. */
export async function getHomeContent(profile: FocusProfile) {
  const data = await loadContent();

  // Highlighted categories come first (in the profile's chosen order), then the rest.
  const highlighted = profile.highlighted_category_ids;
  const rank = (id: string) => (highlighted.includes(id) ? highlighted.indexOf(id) : highlighted.length);
  const categories = data.categories
    .filter(isPublic)
    .sort((a, b) => rank(a.id) - rank(b.id) || a.sort_order - b.sort_order);

  // A service is shown only if it and its category are both public.
  const categoryIds = new Set(categories.map((c) => c.id));
  const services = data.services.filter((s) => isPublic(s) && categoryIds.has(s.category_id));

  return {
    categories,
    services,
    projects: data.projects.filter((p) => isPublic(p) && isForProfile(p, profile.id)),
    experience: data.experience.filter((e) => isPublic(e) && isForProfile(e, profile.id)),
    skills: data.skills.filter((s) => isPublic(s) && isForProfile(s, profile.id)),
    testimonials: data.testimonials.filter(isPublic),
    certificates: data.certificates.filter((c) => isPublic(c) && isForProfile(c, profile.id)),
    faqs: data.faqs.filter((f) => isPublic(f) && isForProfile(f, profile.id)),
    samples: data.samples.filter((s) => isPublic(s) && isForProfile(s, profile.id)),
    education: data.education.filter((e) => isPublic(e) && isForProfile(e, profile.id)),
  };
}

/**
 * The homepage sections a profile actually shows, in its chosen order. Empty
 * sections are left out. Used by the homepage and by the header's nav links,
 * so the two always match.
 */
export async function getHomeSections(profile: FocusProfile): Promise<SectionKey[]> {
  const [settings, content] = await Promise.all([getSettings(), getHomeContent(profile)]);
  const hasContent: Record<SectionKey, boolean> = {
    about: settingsForProfile(settings, profile).about.trim() !== "",
    services: content.services.length > 0,
    experience: content.experience.length > 0,
    samples: content.samples.length > 0,
    projects: content.projects.length > 0,
    skills: content.skills.length > 0,
    education: content.education.length > 0,
    certifications: content.certificates.length > 0,
    testimonials: content.testimonials.length > 0,
    faq: content.faqs.length > 0,
    // "From the blog": only with the blog on, this profile's switch on, and posts to show
    blog: (await getProfilePosts(profile)).length > 0,
    contact: true,
  };
  const hidden = profile.hidden_sections ?? [];
  return completeSectionOrder(profile.section_order).filter(
    (key) => hasContent[key] && !hidden.includes(key),
  );
}

/**
 * Education and Certificates show as one "Credentials" section, at the place
 * of whichever comes first; it keeps the "education" key (its anchor).
 */
export function mergeCredentials(keys: SectionKey[]): SectionKey[] {
  const first = keys.findIndex((k) => k === "education" || k === "certifications");
  if (first === -1) return keys;
  return keys.flatMap((k, i) => {
    if (k !== "education" && k !== "certifications") return [k];
    return i === first ? ["education" as const] : [];
  });
}

/**
 * Nav links for the header: the default profile's sections (used on "/" and
 * pages like a project), plus each profile's own for "/for/[slug]".
 */
export async function getNavSections() {
  const profiles = await getPublicProfiles();
  const defaultProfile = await getProfile();
  const navFor = async (p: FocusProfile) => mergeCredentials(await getHomeSections(p));
  const entries = await Promise.all(profiles.map(async (p) => [p.slug, await navFor(p)] as const));
  return {
    main: defaultProfile ? await navFor(defaultProfile) : [],
    mainSlug: defaultProfile?.slug ?? null, // where the main page's "Blog" link goes
    byProfile: Object.fromEntries(entries) as Record<string, SectionKey[]>,
  };
}

export async function getProject(slug: string) {
  const { projects } = await loadContent();
  return projects.find((p) => p.slug === slug && isPublic(p)) ?? null;
}

export async function getProjectSlugs() {
  const { projects } = await loadContent();
  return projects.filter(isPublic).map((p) => p.slug);
}

export async function getSample(slug: string) {
  const { samples } = await loadContent();
  return samples.find((s) => s.slug === slug && isPublic(s)) ?? null;
}

export async function getSampleSlugs() {
  const { samples } = await loadContent();
  return samples.filter(isPublic).map((s) => s.slug);
}

// ---------------------------------------------------------------------------
// Blog (migration 0025). The database only returns live posts to the public
// site (published, or scheduled with a time that has passed), so drafts and
// future posts never reach these pages. Refreshed every 10 minutes, so a
// scheduled post goes live within about 10 minutes of its time.
// ---------------------------------------------------------------------------

async function loadBlog(): Promise<BlogPost[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  const { data, error } = await createPublicClient().from("blog_posts").select("*");
  if (error) return []; // before migration 0025: no blog yet
  return (data as BlogPost[]).sort((a, b) => publishedDate(b).localeCompare(publishedDate(a)));
}

export async function getBlogSettings() {
  return parseBlogSettings((await getSettings()).blog);
}

/** The blog is on for this profile: the whole blog is on and its "From the blog" section isn't hidden. */
export async function blogOnForProfile(profile: FocusProfile) {
  const settings = await getBlogSettings();
  return settings.enabled && !(profile.hidden_sections ?? []).includes("blog");
}

/** Live posts shown on this profile, newest first (none when its blog is off). */
export async function getProfilePosts(profile: FocusProfile) {
  if (!(await blogOnForProfile(profile))) return [];
  // Nothing ticked in "Show on these profiles" = every profile (like the rest of the site)
  return (await loadBlog()).filter((p) => p.show_for.length === 0 || p.show_for.includes(profile.id));
}

/** Every live post that shows on at least one profile with the blog on (sitemap, related posts). */
export async function getLivePosts() {
  if (!(await getBlogSettings()).enabled) return [];
  const profiles = await getPublicProfiles();
  const onIds = new Set<string>();
  for (const p of profiles) if (await blogOnForProfile(p)) onIds.add(p.id);
  return (await loadBlog()).filter(
    (post) => (post.show_for.length === 0 && onIds.size > 0) || post.show_for.some((id) => onIds.has(id)),
  );
}

/** One live post by its address, or null (also when the blog is off). */
export async function getPost(slug: string) {
  return (await getLivePosts()).find((p) => p.slug === slug) ?? null;
}
