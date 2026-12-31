import { imageBlur } from "@/lib/image-blur";

/**
 * Typed portfolio content for the scroll-driven sections (Phase 8).
 * Fictional placeholder persona/projects — swap these values for real work.
 */

export type Project = {
  slug: string;
  title: string;
  year: string;
  tags: readonly string[];
  description: string;
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
    blurDataURL: string;
  };
  link: string;
};

export type Stat = {
  value: number;
  suffix: string;
  label: string;
};

export type ProcessStep = {
  step: string;
  title: string;
  description: string;
  outputs: readonly string[];
};

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
};

export const projects: readonly Project[] = [
  {
    slug: "aurelia",
    title: "Aurelia",
    year: "2026",
    tags: ["Brand Identity", "WebGL", "Motion"],
    description:
      "A launch experience for a spatial-audio studio — liquid chrome forms that bend to the pointer and score the scroll.",
    image: {
      src: "/images/work-01.jpg",
      alt: "Flowing ribbons of silver and tungsten light orbiting a bright chrome core on a dark field.",
      width: 1600,
      height: 1200,
      blurDataURL: imageBlur["work-01"],
    },
    link: "https://adrianvale.studio/work/aurelia",
  },
  {
    slug: "atlas-of-silence",
    title: "Atlas of Silence",
    year: "2025",
    tags: ["Art Direction", "Editorial", "Next.js"],
    description:
      "A digital atlas for an architecture biennale — layered terrain that opens as you read, built for slow, deliberate browsing.",
    image: {
      src: "/images/work-02.jpg",
      alt: "Topographic relief of stacked obsidian contour layers with a single amber-lit valley.",
      width: 1600,
      height: 1200,
      blurDataURL: imageBlur["work-02"],
    },
    link: "https://adrianvale.studio/work/atlas-of-silence",
  },
  {
    slug: "monolith",
    title: "Monolith",
    year: "2025",
    tags: ["Identity", "3D", "Creative Direction"],
    description:
      "A gallery identity carved from plaster, glass, and light — one modular system stretched from print to interactive kiosk.",
    image: {
      src: "/images/work-03.jpg",
      alt: "A bone-coloured plaster arch, smoked-glass sphere, and slim brass rod arranged in tungsten light.",
      width: 1600,
      height: 1200,
      blurDataURL: imageBlur["work-03"],
    },
    link: "https://adrianvale.studio/work/monolith",
  },
  {
    slug: "signal-noise",
    title: "Signal / Noise",
    year: "2024",
    tags: ["Generative", "Three.js", "Sound"],
    description:
      "A generative data sculpture turning network traffic into light trails — part gallery installation, part live dashboard.",
    image: {
      src: "/images/work-04.jpg",
      alt: "Concentric arcs and fine radial light trails converging on a single luminous amber point.",
      width: 1600,
      height: 1200,
      blurDataURL: imageBlur["work-04"],
    },
    link: "https://adrianvale.studio/work/signal-noise",
  },
];

export const about = {
  bio: [
    "I'm Adrian — a designer and creative developer working at the intersection of art direction and front-end engineering. I help studios and ambitious brands turn ideas into digital experiences with a point of view: considered typography, deliberate motion, and performance that never gets in the way.",
    "Every project starts as a story and ends as a system. Whether it's a launch site, an identity, or a real-time installation, I stay hands-on from the first sketch to the last easing curve — so the thing that ships is the thing we imagined.",
  ],
  visual: {
    src: "/images/about-studio.jpg",
    alt: "A dark studio corner after hours: a warm tungsten lamp lighting a stone plinth with a glass prism, a chrome sphere, and a brass ring.",
    width: 1000,
    height: 1250,
    blurDataURL: imageBlur["about-studio"],
  },
} as const;

export const stats: readonly Stat[] = [
  { value: 8, suffix: "+", label: "Years directing" },
  { value: 46, suffix: "", label: "Projects shipped" },
  { value: 24, suffix: "", label: "Studios & clients" },
];

export const skills: readonly string[] = [
  "Art Direction",
  "Motion Design",
  "WebGL / Three.js",
  "GSAP",
  "React & Next.js",
  "Typography",
  "Brand Systems",
  "Creative Prototyping",
  "Design Engineering",
  "Sound & Interaction",
];

export const processSteps: readonly ProcessStep[] = [
  {
    step: "01",
    title: "Discover",
    description:
      "We frame the story, the audience, and what success looks like before a single pixel moves.",
    outputs: ["Stakeholder workshops", "Narrative & sitemap", "Technical scoping"],
  },
  {
    step: "02",
    title: "Design",
    description:
      "Art direction, type, and interaction are shaped together into one coherent visual system.",
    outputs: ["Art direction", "Design system", "Motion studies"],
  },
  {
    step: "03",
    title: "Build",
    description:
      "Clean, accessible front-end code with motion engineered to hold 60fps on real devices.",
    outputs: ["Next.js build", "WebGL & motion", "CMS integration"],
  },
  {
    step: "04",
    title: "Polish",
    description:
      "Timing, easing, performance, and the tiny details that make the work feel inevitable.",
    outputs: ["Performance pass", "Accessibility audit", "Launch support"],
  },
];

export const testimonials: readonly Testimonial[] = [
  {
    quote:
      "Adrian doesn't decorate a page — he directs it. The launch felt like a title sequence, and our demo requests doubled in the first month.",
    name: "Maya Lindqvist",
    role: "Creative Director, Halden Studio",
    initials: "ML",
  },
  {
    quote:
      "Rare to find someone who can hold art direction and ship production code at the same level. Every detail arrived considered, on time, and calmer than we were.",
    name: "Tomás Ferreira",
    role: "Founder, Aurelia Audio",
    initials: "TF",
  },
  {
    quote:
      "He turned a dense archive into something people actually want to wander through. The site is fast, accessible, and still feels like an object.",
    name: "Priya Raman",
    role: "Head of Digital, Biennale of Architecture",
    initials: "PR",
  },
];
