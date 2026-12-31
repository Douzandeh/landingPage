import { About } from "@/components/sections/about";
import { Contact } from "@/components/sections/contact";
import { Hero } from "@/components/sections/hero";
import { Process } from "@/components/sections/process";
import { SelectedWork } from "@/components/sections/selected-work";
import { Testimonials } from "@/components/sections/testimonials";
import { getProfilePageJsonLd } from "@/lib/structured-data";

export default function Home() {
  const jsonLd = JSON.stringify(getProfilePageJsonLd()).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <Hero />
      <SelectedWork />
      <About />
      <Process />
      <Testimonials />
      <Contact />
    </>
  );
}
