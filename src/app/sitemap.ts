import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

/** Single-page site: one canonical URL (sections are in-page anchors). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteConfig.url}/`,
      lastModified: "2027-01-01",
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
