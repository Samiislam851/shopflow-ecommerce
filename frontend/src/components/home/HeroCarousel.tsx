"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

export interface BannerSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  /** Photo in /public. It is always shown whole, never cropped. */
  image: string;
  /** Describes the photo for screen readers. */
  imageAlt: string;
  /** Photo width / height, so the photo can be laid out without cropping it. */
  imageRatio: number;
  /** Banner colour behind the photo; matches the photo's edges so the photo blends in. */
  background: string;
}

const AUTOPLAY_MS = 5000;

// The photo fades into the banner colour at its edges (left and right, plus the bottom on mobile
// where the copy sits under it), so no photo edge shows.
const photoClass =
  "absolute top-0 left-1/2 h-[58%] -translate-x-1/2 " +
  "[mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent),linear-gradient(to_bottom,#000_68%,transparent)] " +
  "[mask-composite:intersect] " +
  "md:right-[5%] md:left-auto md:h-full md:translate-x-0 " +
  "md:[mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent)]";

/**
 * Sliding banner built on CSS scroll-snap: swiping, trackpads and keyboard
 * scrolling work natively. Autoplay pauses on hover/focus, via the pause
 * button, and is off entirely for people who prefer reduced motion.
 */
export function HeroCarousel({ slides }: { slides: BannerSlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  function goTo(next: number) {
    const track = trackRef.current;
    if (!track) return;
    const target = (next + slides.length) % slides.length;
    track.scrollTo({ left: target * track.clientWidth, behavior: "smooth" });
  }

  const playing = !userPaused && !hovering && !reducedMotion;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const current = Math.round(track.scrollLeft / track.clientWidth);
      const target = (current + 1) % slides.length;
      track.scrollTo({ left: target * track.clientWidth, behavior: "smooth" });
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [playing, slides.length]);

  const arrow =
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-blue-800 shadow hover:bg-white sm:flex";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
    >
      <div
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={i !== index}
            className="relative h-72 w-full shrink-0 snap-center overflow-hidden text-white md:h-[21.6rem]"
            style={{ backgroundColor: slide.background }}
          >
            {/* The photo is shown whole, never cropped, on a banner colour that matches its edges.
                Desktop: photo on the right, copy on the left. Mobile: photo on top, copy below it. */}
            <div
              className={photoClass}
              style={{ aspectRatio: slide.imageRatio }}
            >
              <Image
                src={slide.image}
                alt={slide.imageAlt}
                fill
                priority={i === 0}
                sizes="(min-width: 768px) 640px, 330px"
                className="object-cover"
              />
            </div>
            <div className="absolute inset-0 flex flex-col justify-end px-5 pb-12 sm:px-10 md:max-w-[46%] md:justify-center md:px-14 md:pb-10">
              <p className="text-xs font-semibold tracking-widest text-blue-100 uppercase">{slide.eyebrow}</p>
              <h2 className="mt-1 text-xl leading-tight font-bold text-balance md:text-3xl">{slide.title}</h2>
              <p className="mt-1 line-clamp-2 hidden max-w-md text-sm text-blue-50 sm:block">{slide.description}</p>
              <Link
                href={slide.href}
                tabIndex={i === index ? 0 : -1}
                className="mt-3 inline-flex h-10 w-fit items-center rounded-lg bg-white px-6 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                {slide.cta}
              </Link>
            </div>
          </div>
        ))}
      </div>

      <button type="button" aria-label="Previous slide" onClick={() => goTo(index - 1)} className={`${arrow} left-3`}>
        <ChevronLeftIcon className="size-5" />
      </button>
      <button type="button" aria-label="Next slide" onClick={() => goTo(index + 1)} className={`${arrow} right-3`}>
        <ChevronRightIcon className="size-5" />
      </button>

      <div className="absolute bottom-3 left-5 z-10 flex items-center gap-2 sm:left-10 md:left-14">
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index}
            onClick={() => goTo(i)}
            className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
          />
        ))}
        <button
          type="button"
          aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
          onClick={() => setUserPaused((v) => !v)}
          className="ml-2 flex size-6 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
        >
          {userPaused ? (
            <svg viewBox="0 0 24 24" className="size-3" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15l13-7.500z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-3" fill="currentColor" aria-hidden="true">
              <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
            </svg>
          )}
        </button>
      </div>
    </section>
  );
}
