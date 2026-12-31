import { MobileMenu } from "@/components/layout/mobile-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Wordmark } from "@/components/layout/wordmark";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/lib/site";

/** Sticky top bar: wordmark, primary nav, and the mobile menu. */
// Solid background (no backdrop-filter): a filter on the header would become
// the containing block for the fixed mobile-menu overlay.
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <Container className="flex h-header items-center justify-between gap-6">
        <Wordmark />

        <div className="flex items-center gap-3 md:gap-6">
          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-7">
              {siteConfig.nav.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="group relative inline-flex py-2 font-mono text-label uppercase text-ink-muted transition-colors duration-[var(--duration-micro)] ease-signature hover:text-ink"
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-accent transition-transform duration-[var(--duration-micro)] ease-signature group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <ThemeToggle />
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
