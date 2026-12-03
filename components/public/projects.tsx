import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Project } from "@/lib/types";
import { TechTag } from "./badges";
import { SiteImage } from "./site-image";
import { Reveal } from "./reveal";
import { Section } from "./section";

// Projects as zigzag rows: picture and text side by side, swapping sides on
// every row. The featured project (if any) goes first, with a "Featured" label.
export function Projects({ items, tinted }: { items: Project[]; tinted: boolean }) {
  if (items.length === 0) return null;

  const featured = items.find((p) => p.featured);
  const ordered = featured ? [featured, ...items.filter((p) => p !== featured)] : items;

  return (
    <Section id="projects" eyebrow="Projects" title="Things I've built" tinted={tinted}>
      <ol className="space-y-14 sm:space-y-20">
        {ordered.map((project, i) => {
          const flip = i % 2 === 1;
          return (
            <li key={project.id}>
              <Reveal>
                <Link
                  href={`/projects/${project.slug}`}
                  className="group grid items-center gap-6 md:grid-cols-2 md:gap-12"
                >
                  <div className={`relative ${flip ? "md:order-2" : ""}`}>
                    {/* An offset ember frame behind the picture (decoration) */}
                    <span
                      aria-hidden
                      className={`absolute inset-0 translate-y-3 rounded-2xl border-2 border-accent transition-transform duration-300 ${
                        flip ? "-translate-x-3" : "translate-x-3"
                      } group-hover:translate-x-0 group-hover:translate-y-0`}
                    />
                    <SiteImage
                      src={project.cover_image}
                      alt=""
                      sizes="(min-width: 1152px) 528px, (min-width: 768px) 45vw, 100vw"
                      placeholderLabel="Cover image"
                      className="relative aspect-video rounded-2xl border border-border"
                      imageClassName="transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div>
                    <p className="font-mono text-sm text-accent-text">
                      {String(i + 1).padStart(2, "0")}
                      {project === featured && (
                        <span className="ml-3 rounded-full bg-accent/15 px-2.5 py-0.5 font-sans text-xs font-semibold tracking-[0.15em] uppercase">
                          Featured
                        </span>
                      )}
                    </p>
                    <h3 className="mt-2 text-2xl font-bold sm:text-3xl">{project.title}</h3>
                    <p className="mt-3 text-lg leading-relaxed text-muted">{project.summary}</p>
                    <TagList tags={project.tech_stack} />
                    <span className="mt-6 inline-flex items-center gap-2 font-semibold text-primary-dark">
                      View project
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden
                      />
                    </span>
                  </div>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tech stack">
      {tags.map((tag) => (
        <li key={tag}>
          <TechTag>{tag}</TechTag>
        </li>
      ))}
    </ul>
  );
}
