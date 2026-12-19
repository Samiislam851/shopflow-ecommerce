import { HeroCarousel, type BannerSlide } from "./HeroCarousel";

// Banner copy is editorial content, so it lives here rather than in the catalogue.
// Each photo is shown whole (never cropped) on a banner colour that matches its edges.
const SLIDES: BannerSlide[] = [
  {
    id: "phones",
    image: "/banners/phones-black.jpg",
    imageAlt: "A black smartphone with a gold edge on a black background",
    imageRatio: 1600 / 900,
    background: "#040404",
    eyebrow: "New arrivals",
    title: "The latest smartphones",
    description: "Flagship cameras, all-day batteries and 5G, from the brands you know.",
    href: "/products?category=Phone%2C%20Tab%20and%20Accessories",
    cta: "Shop smartphones",
  },
  {
    id: "watches",
    image: "/banners/watch-navy.jpg",
    imageAlt: "A smartwatch with a dark blue silicone strap on a dark background",
    imageRatio: 1600 / 1067,
    background: "#0b0c0f",
    eyebrow: "Wearables",
    title: "Smartwatches for every wrist",
    description: "Track your day, your workouts and your sleep.",
    href: "/products?category=Wearable%20Technologies",
    cta: "Shop watches",
  },
  {
    id: "audio",
    image: "/banners/earbuds-orange.jpg",
    imageAlt: "In-ear earphones hanging on a glowing orange box in a dark room",
    imageRatio: 1600 / 900,
    background: "#0c1114",
    eyebrow: "Audio",
    title: "Sound that moves with you",
    description: "Noise-cancelling earbuds and headphones for commute, gym and focus.",
    href: "/products?category=Sound%20and%20Audio%20System",
    cta: "Shop earphones",
  },
  {
    id: "laptops",
    image: "/banners/laptop-dark.jpg",
    imageAlt: "A thin laptop with a glowing white screen on a dark desk",
    imageRatio: 1600 / 1067,
    background: "#131314",
    eyebrow: "Work & create",
    title: "Laptops built for the job",
    description: "Thin, fast and ready to go wherever you work.",
    href: "/products?category=Computer%20Accessories",
    cta: "Shop laptops",
  },
];

export function HomeBanner() {
  return <HeroCarousel slides={SLIDES} />;
}
