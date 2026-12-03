"use server";

import { requireAdmin } from "@/lib/auth";
import { ALL_SECTIONS, type SectionKey, type Status, type WorkValue } from "@/lib/types";
import {
  type ActionResult,
  cleanWorkValues,
  contentChanged,
  dbError,
  fail,
  isOwnFileUrl,
  nextSortOrder,
  ok,
  removeFile,
  SLUG_PATTERN,
  slugify,
  UUID_PATTERN,
} from "./shared";

const STATUSES: Status[] = ["active", "coming_soon", "hidden"];
const SECTIONS = ALL_SECTIONS;

export type ProfileInput = {
  id?: string; // missing = new profile
  label: string;
  slug: string;
  headline: string;
  pitch: string;
  status: Status;
  resume_url: string | null;
  highlighted_category_ids: string[];
  section_order: SectionKey[];
  hidden_sections?: SectionKey[];
  // Migration 0019; left out (undefined) until it's run. Empty text or null
  // values = use the shared Site settings one.
  about?: string | null;
  availability_text?: string | null;
  work_values?: WorkValue[] | null;
  // Migration 0024; left out (undefined) until it's run
  promo_video_url?: string | null;
  promo_poster_url?: string | null;
  promo_caption?: string | null;
  promo_enabled?: boolean;
};

export async function saveProfile(input: ProfileInput): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const label = input.label.trim();
  const slug = input.slug.trim() || slugify(label);
  if (!label || label.length > 60) return fail("Label is required (60 characters max).");
  if (!SLUG_PATTERN.test(slug)) return fail("URL name can only use lowercase letters, numbers, and dashes.");
  if (input.headline.length > 200) return fail("Headline is too long (200 max).");
  if (input.pitch.length > 600) return fail("Pitch is too long (600 max).");
  if (!STATUSES.includes(input.status)) return fail("Invalid status.");
  if (input.id && !UUID_PATTERN.test(input.id)) return fail("Invalid request.");
  if (input.resume_url && !isOwnFileUrl(input.resume_url, "resumes"))
    return fail("Résumé must be uploaded here.");
  if (
    input.highlighted_category_ids.length > 20 ||
    !input.highlighted_category_ids.every((id) => UUID_PATTERN.test(id))
  ) {
    return fail("Invalid highlighted categories.");
  }
  // Section order must list every section exactly once
  const sections = input.section_order;
  if (sections.length !== SECTIONS.length || !SECTIONS.every((s) => sections.includes(s))) {
    return fail("Invalid section order.");
  }

  // Contact can't be hidden: it's how clients reach you
  const hidden = input.hidden_sections;
  if (hidden && (!hidden.every((s) => SECTIONS.includes(s)) || hidden.includes("contact"))) {
    return fail("Invalid hidden sections.");
  }

  // This profile's own About, values and availability badge (all optional)
  const about = input.about?.trim() || null;
  const availability = input.availability_text?.trim() || null;
  if (about && about.length > 5000) return fail("About text is too long (5000 characters max).");
  if (availability && availability.length > 150) return fail("Availability text is too long (150 max).");
  // The promo video and its poster must be uploaded here
  const promoReady = input.promo_enabled !== undefined;
  const promoVideo = input.promo_video_url || null;
  const promoPoster = input.promo_poster_url || null;
  const promoCaption = input.promo_caption?.trim() || null;
  if (promoVideo && !isOwnFileUrl(promoVideo, "videos"))
    return fail("The promo video must be uploaded here.");
  if (promoPoster && !isOwnFileUrl(promoPoster, "images"))
    return fail("The poster image must be uploaded here.");
  if (promoCaption && promoCaption.length > 160) return fail("The video caption is too long (160 max).");

  let workValues: WorkValue[] | null | undefined = input.work_values;
  if (workValues) {
    const cleaned = cleanWorkValues(workValues);
    if (typeof cleaned === "string") return fail(cleaned);
    workValues = cleaned;
  }

  const values = {
    label,
    slug,
    headline: input.headline.trim(),
    pitch: input.pitch.trim(),
    status: input.status,
    resume_url: input.resume_url,
    highlighted_category_ids: input.highlighted_category_ids,
    section_order: sections,
    ...(hidden !== undefined && { hidden_sections: [...new Set(hidden)] }),
    ...(input.about !== undefined && { about }),
    ...(input.availability_text !== undefined && { availability_text: availability }),
    ...(workValues !== undefined && { work_values: workValues }),
    ...(promoReady && {
      promo_video_url: promoVideo,
      promo_poster_url: promoPoster,
      promo_caption: promoCaption,
      promo_enabled: Boolean(input.promo_enabled),
    }),
  };

  let oldResume: string | null = null;
  let oldVideo: string | null = null;
  let oldPoster: string | null = null;
  let error;
  if (input.id) {
    const { data: before } = await supabase
      .from("focus_profiles")
      .select(promoReady ? "resume_url, promo_video_url, promo_poster_url" : "resume_url")
      .eq("id", input.id)
      .single<{
        resume_url: string | null;
        promo_video_url?: string | null;
        promo_poster_url?: string | null;
      }>();
    oldResume = before?.resume_url ?? null;
    oldVideo = before?.promo_video_url ?? null;
    oldPoster = before?.promo_poster_url ?? null;
    ({ error } = await supabase.from("focus_profiles").update(values).eq("id", input.id));
  } else {
    ({ error } = await supabase
      .from("focus_profiles")
      .insert({ ...values, sort_order: await nextSortOrder(supabase, "focus_profiles") }));
  }
  if (error) {
    if (error.code === "23505") return fail(`Another profile already uses the URL /for/${slug}.`);
    if (error.code === "PGRST204" && /about|availability_text|work_values/.test(error.message)) {
      return fail(
        "Per-profile About and values need a one-time setup. Run supabase/migrations/0019_profile_text.sql first.",
      );
    }
    if (error.code === "PGRST204" && /promo_/.test(error.message)) {
      return fail("Promo videos need a one-time setup. Run supabase/migrations/0024_promo_video.sql first.");
    }
    return dbError("save the profile", error);
  }

  // Replaced or removed the résumé? Delete the old PDF.
  if (oldResume && oldResume !== input.resume_url) await removeFile(supabase, oldResume, "resumes");
  // Same for a replaced or removed promo video or poster
  if (promoReady && oldVideo && oldVideo !== promoVideo) await removeFile(supabase, oldVideo, "videos");
  if (promoReady && oldPoster && oldPoster !== promoPoster) await removeFile(supabase, oldPoster, "images");

  contentChanged();
  return ok(input.id ? "Profile saved." : "Profile added.");
}

/** Makes this profile the one shown at "/". */
export async function setDefaultProfile(id: string): Promise<ActionResult> {
  if (!UUID_PATTERN.test(id)) return fail("Invalid request.");
  const { supabase } = await requireAdmin();

  const { data: profile } = await supabase
    .from("focus_profiles")
    .select("label, status")
    .eq("id", id)
    .single();
  if (!profile) return fail("Profile not found.");
  if (profile.status === "hidden") return fail("Make this profile visible before setting it as the default.");

  const { error } = await supabase.from("site_settings").update({ default_profile_id: id }).eq("id", 1);
  if (error) return dbError("set the default profile", error);

  contentChanged();
  return ok(`${profile.label} is now shown at your main URL.`);
}
