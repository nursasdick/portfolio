import {
  getBlogSettings,
  getHomeContent,
  getHomeSections,
  getProfilePosts,
  getSettings,
  mergeCredentials,
} from "@/lib/content";
import { type FocusProfile, promoVideoFor, settingsForProfile } from "@/lib/types";
import { About } from "./about";
import { BlogPreview } from "./blog/blog-preview";
import { Contact } from "./contact";
import { Credentials } from "./credentials";
import { Experience } from "./experience";
import { Faq } from "./faq";
import { Hero } from "./hero";
import { Projects } from "./projects";
import { Samples } from "./samples";
import { Services } from "./services";
import { Skills } from "./skills";
import { Testimonials } from "./testimonials";
import { whatsappLink } from "./whatsapp-button";

// Shared by "/" and "/for/[profile]": renders the hero, then the other
// sections in the order the profile chose.
export async function HomePage({ profile, mainPage = false }: { profile: FocusProfile; mainPage?: boolean }) {
  const [sharedSettings, content, allSections, posts, blog] = await Promise.all([
    getSettings(),
    getHomeContent(profile),
    getHomeSections(profile), // empty sections are dropped, so the tinted backgrounds still alternate
    getProfilePosts(profile), // "From the blog" (empty when this profile's blog is off)
    getBlogSettings(),
  ]);
  // This profile's own About, values and availability badge, where it has them
  const settings = settingsForProfile(sharedSettings, profile);
  // The promo video shows only on the profile's own page (/for/...), when one is
  // uploaded and switched on. Without it, the page looks exactly as before.
  const promo = promoVideoFor(profile, mainPage);
  // Education and Certificates show together as one "Credentials" section
  const sections = mergeCredentials(allSections);
  // The hero's row of main services: the first 3 that are open for work
  const topServices = content.services.filter((s) => s.status === "active").slice(0, 3);

  return (
    <>
      <Hero
        settings={settings}
        profile={profile}
        services={topServices}
        promo={
          promo
            ? {
                ...promo,
                whatsappUrl: whatsappLink(
                  settings.social_links,
                  settings.name.split(" ")[0] || settings.name,
                ),
              }
            : undefined
        }
      />
      {sections.map((key, i) => {
        const tinted = i % 2 === 0; // every other section gets the soft background
        switch (key) {
          case "about":
            return <About key={key} settings={settings} tinted={tinted} withPhoto={!!promo} />;
          case "services":
            return (
              <Services
                key={key}
                categories={content.categories}
                services={content.services}
                tinted={tinted}
              />
            );
          case "experience":
            return <Experience key={key} items={content.experience} tinted={tinted} />;
          case "samples":
            return <Samples key={key} items={content.samples} tinted={tinted} />;
          case "projects":
            return <Projects key={key} items={content.projects} tinted={tinted} />;
          case "skills":
            return <Skills key={key} items={content.skills} tinted={tinted} />;
          case "education":
          case "certifications":
            return (
              <Credentials
                key={key}
                education={allSections.includes("education") ? content.education : []}
                certificates={allSections.includes("certifications") ? content.certificates : []}
                tinted={tinted}
              />
            );
          case "testimonials":
            return <Testimonials key={key} items={content.testimonials} tinted={tinted} />;
          case "faq":
            return <Faq key={key} items={content.faqs} tinted={tinted} />;
          case "blog":
            return (
              <BlogPreview
                key={key}
                posts={posts}
                count={blog.previewCount}
                profileSlug={profile.slug}
                tinted={tinted}
              />
            );
          case "contact":
            return <Contact key={key} settings={settings} profileSlug={profile.slug} tinted={tinted} />;
        }
      })}
    </>
  );
}
