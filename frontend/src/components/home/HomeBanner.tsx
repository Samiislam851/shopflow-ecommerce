import { HeroCarousel, type BannerSlide } from "./HeroCarousel";

// Banner copy is editorial content, so it lives here rather than in the catalogue.
const SLIDES: BannerSlide[] = [
  {
    id: "phones",
    image: "/banners/smartphones.jpg",
    imageAlt: "A smartphone resting on a laptop keyboard",
    imagePosition: "60% 50%",
    eyebrow: "New arrivals",
    title: "The latest smartphones",
    description: "Flagship cameras, all-day batteries and 5G, from the brands you know.",
    href: "/products?category=smartphones",
    cta: "Shop smartphones",
  },
  {
    id: "watches",
    image: "/banners/watches.jpg",
    imageAlt: "A smartwatch showing its app grid",
    imagePosition: "50% 50%",
    eyebrow: "Wearables",
    title: "Smartwatches for every wrist",
    description: "Track your day, your workouts and your sleep.",
    href: "/products?category=watches",
    cta: "Shop watches",
  },
  {
    id: "audio",
    image: "/banners/earphones.jpg",
    imageAlt: "Three pairs of wireless earbuds in their charging cases",
    imagePosition: "50% 50%",
    eyebrow: "Audio",
    title: "Sound that moves with you",
    description: "Noise-cancelling earbuds and headphones for commute, gym and focus.",
    href: "/products?category=earphones",
    cta: "Shop earphones",
  },
  {
    id: "laptops",
    image: "/banners/laptops.jpg",
    imageAlt: "Hands typing on a laptop with a phone on the desk",
    imagePosition: "50% 45%",
    eyebrow: "Work & create",
    title: "Laptops built for the job",
    description: "Thin, fast and ready to go wherever you work.",
    href: "/products?category=laptops",
    cta: "Shop laptops",
  },
];

export function HomeBanner() {
  return <HeroCarousel slides={SLIDES} />;
}
