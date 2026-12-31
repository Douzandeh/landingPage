import { skills } from "@/lib/content";
import { siteConfig } from "@/lib/site";

/**
 * schema.org ProfilePage + Person graph for the single-page portfolio.
 * Rendered as JSON-LD in `src/app/page.tsx`.
 */
export function getProfilePageJsonLd() {
  const base = siteConfig.url;
  const personId = `${base}/#person`;
  const pageId = `${base}/#profile`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": pageId,
        url: `${base}/`,
        name: `${siteConfig.name} — ${siteConfig.role}`,
        description: siteConfig.hero.tagline,
        inLanguage: "en",
        isPartOf: { "@id": `${base}/#website` },
        mainEntity: { "@id": personId },
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: `${siteConfig.name} — Portfolio`,
        description: siteConfig.hero.tagline,
        inLanguage: "en",
        publisher: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: siteConfig.name,
        jobTitle: siteConfig.role,
        email: siteConfig.email,
        url: `${base}/`,
        image: `${base}/og-image.jpg`,
        address: {
          "@type": "PostalAddress",
          addressLocality: siteConfig.location,
        },
        sameAs: siteConfig.socials.map((social) => social.href),
        knowsAbout: [...skills],
      },
    ],
  };
}
