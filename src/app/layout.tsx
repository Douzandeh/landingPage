import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Manrope } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { GrainOverlay } from "@/components/layout/grain-overlay";
import { Header } from "@/components/layout/header";
import { MobileFullscreen } from "@/components/layout/mobile-fullscreen";
import { Preloader } from "@/components/layout/preloader";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { CursorFollower } from "@/components/ui/cursor-follower";
import { PRELOADER_INIT_SCRIPT } from "@/lib/preloader-script";
import { siteConfig } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "lenis/dist/lenis.css";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const title = `${siteConfig.name} — ${siteConfig.role}`;
const description = siteConfig.hero.tagline;
const ogImage = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — ${siteConfig.role}. Cinematic dark studio portfolio.`,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: title, template: `%s — ${siteConfig.name}` },
  description,
  applicationName: `${siteConfig.name} Portfolio`,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  keywords: [
    "creative developer",
    "designer",
    "portfolio",
    "motion design",
    "WebGL",
    "Next.js",
    "GSAP",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: `${siteConfig.name} — Portfolio`,
    title,
    description,
    locale: "en_US",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [ogImage.url],
  },
  robots: { index: true, follow: true },
  appleWebApp: {
    capable: true,
    title: siteConfig.name,
    statusBarStyle: "black",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: "#0a0a0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${bricolage.variable} ${manrope.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        {/* Legacy iOS standalone hint (modern iOS reads the PWA manifest). */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* Applies a stored theme before first paint (no FOUC); dark is the default. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Shows/locks the preloader (or skips it) before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: PRELOADER_INIT_SCRIPT }} />
        <noscript
          dangerouslySetInnerHTML={{
            __html:
              '<style>[data-preloader-overlay]{display:none!important}html[data-preloader="active"]{overflow:auto!important}</style>',
          }}
        />
      </head>
      <body id="top" className="flex min-h-full flex-col font-sans">
        <SmoothScroll>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-5 focus:py-2.5 focus:font-mono focus:text-label focus:uppercase focus:text-on-accent"
          >
            Skip to content
          </a>
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer />
          <GrainOverlay />
          <CursorFollower />
          <Preloader />
          <MobileFullscreen />
        </SmoothScroll>
      </body>
    </html>
  );
}
