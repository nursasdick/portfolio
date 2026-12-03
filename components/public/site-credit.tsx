// The last line of every public page: who designed and built this website,
// and how to reach him for a website like it. Fixed text (not in the admin),
// because it is about the web designer, not the site owner.
const DESIGNER = {
  name: "Hud Jamalul",
  links: [
    { label: "Portfolio", url: "https://hud-jamalul.vercel.app" },
    { label: "Email", url: "mailto:hudjamalul@gmail.com" },
    { label: "Facebook", url: "https://www.facebook.com/share/19se9nS5Do/" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/hudjamalul" },
  ],
};

export function SiteCredit() {
  return (
    <div className="border-t border-border">
      {/* Extra room on the right on wider screens, so the floating WhatsApp
          button never covers the links */}
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:pr-24">
        <p>
          Website designed and built by <span className="font-semibold text-foreground">{DESIGNER.name}</span>
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {DESIGNER.links.map((link) => (
            <li key={link.label}>
              <a
                href={link.url}
                {...(link.url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                className="underline-offset-4 hover:text-primary-dark hover:underline"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
