import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { getPublicProfiles } from "@/lib/content";
import { UUID_PATTERN } from "@/lib/admin/shared";
import { createPublicClient } from "@/lib/supabase/public";
import { promoVideoFor } from "@/lib/types";

// A profile's promo video was played, or watched to the end: one row in
// promo_video_events (like résumé downloads). No visitor details are stored,
// and the admin's own visits aren't counted.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { profileId?: unknown; kind?: unknown } | null;
  const profileId = typeof body?.profileId === "string" ? body.profileId : "";
  const kind = body?.kind === "play" || body?.kind === "complete" ? body.kind : null;
  if (!UUID_PATTERN.test(profileId) || !kind) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Only profiles that really show a video, and never the admin
  const [admin, profiles] = await Promise.all([getAdmin(), getPublicProfiles()]);
  const profile = profiles.find((p) => p.id === profileId);
  if (admin || !profile || !promoVideoFor(profile)) {
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  const { error } = await createPublicClient()
    .from("promo_video_events")
    .insert({ profile_id: profileId, kind });
  if (error) console.error("Couldn't count a promo video event:", error.message);
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
