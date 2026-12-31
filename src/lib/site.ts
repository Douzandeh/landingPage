/**
 * Site-wide content configuration.
 * Fictional placeholder persona — swap these values for real details.
 */
export const siteConfig = {
  /** Studio brand shown in the hero, wordmark and metadata. */
  name: "After Hours",
  role: "Designer & Creative Developer",
  /** Production origin used for canonical URLs, Open Graph, sitemap, JSON-LD. */
  url: "https://adrianvale.studio",
  email: "hello@adrianvale.studio",
  location: "Lisbon",
  /** Display-only copyright line (kept as requested). */
  copyright: "© 2026 Adrian Vale. All rights reserved.",
  /** Site author credit shown in the footer. */
  credit: "Hossein Douzandeh",
  hero: {
    tagline:
      "I design and build cinematic web experiences where type, motion, and code share the same frame.",
    availability: "Available for select projects",
    volume: "Portfolio — Vol. 01",
  },
  nav: [
    { label: "Work", href: "#work" },
    { label: "About", href: "#about" },
    { label: "Process", href: "#process" },
    { label: "Contact", href: "#contact" },
  ],
  /** Display-only list for the fictional demo persona (intentionally not linked). */
  socials: ["GitHub", "LinkedIn", "Instagram", "Dribbble"],
} as const;
