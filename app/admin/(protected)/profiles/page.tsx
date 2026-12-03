import { type PromoStats, ProfilesManager } from "@/components/admin/profiles-manager";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import type { FocusProfile, ServiceCategory } from "@/lib/types";

export const metadata = { title: "Profiles" };

export default async function ProfilesPage() {
  const { supabase } = await requireAdmin();
  const [profiles, categories, settings, promoEvents] = await Promise.all([
    supabase.from("focus_profiles").select("*").order("sort_order"),
    supabase.from("service_categories").select("*").order("sort_order"),
    supabase.from("site_settings").select("default_profile_id").eq("id", 1).maybeSingle(),
    // Promo video plays and "watched to the end" (migration 0024)
    supabase.from("promo_video_events").select("profile_id, kind").limit(100_000),
  ]);
  if (profiles.error) throw new Error(profiles.error.message);

  // null = migration 0024 not run yet
  let promoStats: PromoStats | null = null;
  if (!promoEvents.error) {
    promoStats = {};
    for (const e of promoEvents.data as { profile_id: string; kind: string }[]) {
      const s = (promoStats[e.profile_id] ??= { plays: 0, completions: 0 });
      if (e.kind === "play") s.plays++;
      else if (e.kind === "complete") s.completions++;
    }
  }

  return (
    <>
      <PageHeader
        title="Profiles"
        description="One page per type of job you apply for. Send each employer the matching link."
      />
      <ProfilesManager
        profiles={profiles.data as FocusProfile[]}
        categories={(categories.data ?? []) as ServiceCategory[]}
        defaultProfileId={settings.data?.default_profile_id ?? null}
        promoStats={promoStats}
      />
    </>
  );
}
