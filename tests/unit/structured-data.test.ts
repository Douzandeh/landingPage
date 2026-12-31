import { describe, expect, it } from "vitest";
import { getProfilePageJsonLd } from "@/lib/structured-data";
import { skills } from "@/lib/content";
import { siteConfig } from "@/lib/site";

type JsonLdNode = {
  "@type": string;
  "@id": string;
  [key: string]: unknown;
};

function nodes() {
  const data = getProfilePageJsonLd() as unknown as {
    "@context": string;
    "@graph": JsonLdNode[];
  };
  return {
    data,
    byType: Object.fromEntries(
      data["@graph"].map((node) => [node["@type"], node]),
    ) as Record<"ProfilePage" | "WebSite" | "Person", JsonLdNode>,
  };
}

describe("getProfilePageJsonLd", () => {
  it("is a schema.org graph with ProfilePage, WebSite and Person", () => {
    const { data, byType } = nodes();
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@graph"].map((node) => node["@type"])).toEqual([
      "ProfilePage",
      "WebSite",
      "Person",
    ]);
    expect(byType.ProfilePage).toBeDefined();
    expect(byType.WebSite).toBeDefined();
    expect(byType.Person).toBeDefined();
  });

  it("links the page to the person and the site with stable @ids", () => {
    const { byType } = nodes();
    const base = siteConfig.url;

    expect(byType.ProfilePage.url).toBe(`${base}/`);
    expect(byType.ProfilePage.inLanguage).toBe("en");
    expect(byType.ProfilePage.isPartOf).toEqual({ "@id": `${base}/#website` });
    expect(byType.ProfilePage.mainEntity).toEqual({ "@id": `${base}/#person` });

    expect(byType.WebSite.url).toBe(`${base}/`);
    expect(byType.WebSite.publisher).toEqual({ "@id": `${base}/#person` });
    expect(byType.WebSite["@id"]).toBe(`${base}/#website`);
  });

  it("describes the person with role, contact, location, socials and skills", () => {
    const { byType } = nodes();
    const person = byType.Person;

    expect(person["@id"]).toBe(`${siteConfig.url}/#person`);
    expect(person.name).toBe(siteConfig.name);
    expect(person.jobTitle).toBe(siteConfig.role);
    expect(person.email).toBe(siteConfig.email);
    expect(person.url).toBe(`${siteConfig.url}/`);
    expect(person.image).toBe(`${siteConfig.url}/og-image.jpg`);
    expect(person.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: siteConfig.location,
    });
    expect(person.sameAs).toEqual(siteConfig.socials.map((s) => s.href));
    expect(person.knowsAbout).toEqual([...skills]);
    expect((person.knowsAbout as string[]).length).toBeGreaterThan(0);
  });

  it("serializes to JSON that survives a script tag", () => {
    const json = JSON.stringify(getProfilePageJsonLd()).replace(/</g, "\\u003c");
    expect(json).not.toContain("</script");
    expect(() => JSON.parse(json.replace(/\\u003c/g, "<"))).not.toThrow();
  });
});
