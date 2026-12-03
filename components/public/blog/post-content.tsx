import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/blog";

// A blog post's Markdown as readable HTML. Safe by design: raw HTML in the
// post is ignored (never rendered), and react-markdown drops unsafe link
// targets such as javascript:. Tables, strikethrough and task lists come from
// remark-gfm. H2/H3 get ids so the table of contents can link to them.

const text = (children: React.ReactNode): string =>
  Array.isArray(children)
    ? children.map(text).join("")
    : typeof children === "string" || typeof children === "number"
      ? String(children)
      : children && typeof children === "object" && "props" in children
        ? text((children as { props: { children?: React.ReactNode } }).props.children)
        : "";

const components: Components = {
  // The post title is the page's only H1, so a "# Heading" in a post becomes an H2
  h1: ({ children }) => <h2 id={headingId(text(children))}>{children}</h2>,
  h2: ({ children }) => <h2 id={headingId(text(children))}>{children}</h2>,
  h3: ({ children }) => <h3 id={headingId(text(children))}>{children}</h3>,
  // Images were resized when uploaded, so they're served as-is (no image
  // optimization), and load only when scrolled near
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element -- already resized at upload; skips the image optimizer
      <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
    ) : null,
  // Links to other sites open in a new tab
  a: ({ href, children }) => {
    const external = !!href && /^https?:\/\//.test(href);
    return (
      <a href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
        {children}
      </a>
    );
  },
  // Wide tables scroll sideways instead of breaking the page on phones
  table: ({ children }) => (
    <div className="blog-table">
      <table>{children}</table>
    </div>
  ),
};

export function PostContent({ markdown }: { markdown: string }) {
  return (
    <div className="markdown blog-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
