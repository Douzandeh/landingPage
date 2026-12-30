/**
 * Site-wide content configuration.
 * Fictional placeholder persona — swap these values for real details.
 */
export const siteConfig = {
  name: "Adrian Vale",
  role: "Designer & Creative Developer",
  email: "hello@adrianvale.studio",
  location: "Lisbon",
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
