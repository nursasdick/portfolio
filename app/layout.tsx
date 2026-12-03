import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Lora } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

// Body text and buttons
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

// Headings (serif)
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

// Small labels (skill chips, dates, tags)
const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Site-wide defaults. Each public page sets its own title and description
// (see lib/seo.ts); metadataBase turns links like "/for/engineer" into full URLs.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Proves to Google Search Console that this site is yours. The code comes
  // from Search Console ("HTML tag" method) and is set in Vercel as
  // GOOGLE_SITE_VERIFICATION. Without it, no tag is added.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  title: "Portfolio",
  description: "Portfolio of a Bookkeeping, Data Entry and Admin Virtual Assistant from the Philippines.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: next-themes adds the "dark" class before React loads
    <html
      lang="en"
      className={`${dmSans.variable} ${lora.variable} ${dmMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
