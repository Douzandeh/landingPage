import { Wordmark } from "@/components/layout/wordmark";
import { Reveal } from "@/components/scroll/reveal";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/lib/site";

const linkClass =
  "text-sm text-ink-muted transition-colors duration-[var(--duration-micro)] ease-signature hover:text-accent";

/** Page footer: identity, index, social links, small print, back-to-top. */
export function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="py-12 md:py-16">
        <Reveal
          y={16}
          className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]"
        >
          <div>
            <Wordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-muted">
              {siteConfig.role} crafting cinematic digital experiences. Based in{" "}
              {siteConfig.location}, working worldwide.
            </p>
          </div>

          <nav aria-label="Footer">
            <p className="font-mono text-label uppercase text-ink-faint">Index</p>
            <ul className="mt-4 space-y-2.5">
              {siteConfig.nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Social links">
            <p className="font-mono text-label uppercase text-ink-faint">Elsewhere</p>
            <ul className="mt-4 space-y-2.5">
              {siteConfig.socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`group inline-flex items-center gap-1.5 ${linkClass}`}
                  >
                    {social.label}
                    <span
                      aria-hidden="true"
                      className="text-xs transition-transform duration-[var(--duration-micro)] ease-signature group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    >
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>

        <Reveal
          y={12}
          delay={120}
          start="top bottom"
          className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-mono text-label uppercase text-ink-faint">
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>
          <a
            href="#top"
            className="group inline-flex items-center gap-2 font-mono text-label uppercase text-ink-muted transition-colors duration-[var(--duration-micro)] ease-signature hover:text-accent"
          >
            Back to top
            <span
              aria-hidden="true"
              className="transition-transform duration-[var(--duration-micro)] ease-signature group-hover:-translate-y-0.5"
            >
              ↑
            </span>
          </a>
        </Reveal>
      </Container>
    </footer>
  );
}
