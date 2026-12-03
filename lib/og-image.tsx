import { ImageResponse } from "next/og";
import { type FocusProfile, type SiteSettings, settingsForProfile } from "./types";

// The preview card shown when a profile link is shared (LinkedIn, Messenger,
// email, ...). Rendered as a 1200x630 PNG. Only flexbox layout works here.

export const OG_SIZE = { width: 1200, height: 630 };

const NAVY = "#0f172a";
const BRAND = "#19a7ce";
const BRAND_DARK = "#0b7a99";
const TINT = "#edf8fb";
const MUTED = "#475569";

const isPlaceholder = (text: string) => !text.trim() || /^\[.*\]$/.test(text.trim());

export function profileOgImage(sharedSettings: SiteSettings, profile: FocusProfile | null) {
  const settings = settingsForProfile(sharedSettings, profile);
  const headline = profile && !isPlaceholder(profile.headline) ? profile.headline : null;

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "white", color: NAVY }}>
      <div style={{ display: "flex", width: 24, height: "100%", background: BRAND }} />
      <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "64px 72px", gap: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {profile && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "8px 20px",
                borderRadius: 999,
                border: `2px solid ${BRAND}`,
                background: TINT,
                color: BRAND_DARK,
                fontSize: 28,
              }}
            >
              {profile.label}
            </div>
          )}
          <div style={{ display: "flex", marginTop: 28, fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>
            {settings.name}
          </div>
          {headline && (
            <div style={{ display: "flex", marginTop: 20, fontSize: 36, lineHeight: 1.3, color: MUTED }}>
              {headline.length > 110 ? `${headline.slice(0, 107)}…` : headline}
            </div>
          )}
          <div style={{ display: "flex", marginTop: 36, fontSize: 26, color: BRAND_DARK }}>
            {isPlaceholder(settings.availability_text) ? "Philippines (UTC+8)" : settings.availability_text}
          </div>
        </div>
        {settings.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element -- next/image doesn't work inside ImageResponse
          <img
            src={settings.photo_url}
            alt=""
            width={320}
            height={400}
            style={{ borderRadius: 32, objectFit: "cover", border: `4px solid ${BRAND}` }}
          />
        )}
      </div>
    </div>,
    OG_SIZE,
  );
}

/**
 * The preview for a profile with a promo video: its poster, shown whole and
 * centered on the poster's own dark navy (a vertical poster isn't cropped).
 */
export function promoOgImage(posterUrl: string) {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0b1626 0%, #070d1a 55%, #0a1a2a 100%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered into a PNG, not the page */}
      <img
        src={posterUrl}
        alt=""
        height={OG_SIZE.height}
        style={{ height: OG_SIZE.height, objectFit: "contain" }}
      />
    </div>,
    OG_SIZE,
  );
}
