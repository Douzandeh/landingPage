/**
 * Site-wide content configuration.
 * Fictional placeholder persona — swap these values for real details.
 */
export const siteConfig = {
  name: "Adrian Vale",
  role: "Designer & Creative Developer",
  /** Production origin used for canonical URLs, Open Graph, sitemap, JSON-LD. */
  url: "https://adrianvale.studio",
  email: "hello@adrianvale.studio",
  location: "Lisbon",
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
  socials: [
    { label: "GitHub", href: "https://github.com/adrianvale" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/adrianvale" },
    { label: "Instagram", href: "https://www.instagram.com/adrianvale" },
    { label: "Dribbble", href: "https://dribbble.com/adrianvale" },
  ],
} as const;
