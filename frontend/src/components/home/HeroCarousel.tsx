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
  /** Photo in /public. */
  image: string;
  /** Describes the photo for screen readers. */
  imageAlt: string;
  /** CSS object-position, to keep the product in view when the banner is cropped. */
  imagePosition?: string;
}

const AUTOPLAY_MS = 5000;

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
            className="grid w-full shrink-0 snap-center grid-rows-[11rem_auto] bg-gradient-to-br from-blue-800 to-blue-600 text-white md:min-h-[26rem] md:grid-cols-[5fr_7fr] md:grid-rows-1"
          >
            {/* Photo: shown whole and uncovered; on desktop it sits to the right of the copy. */}
            <div className="relative md:order-2">
              <Image
                src={slide.image}
                alt={slide.imageAlt}
                fill
                priority={i === 0}
                sizes="(min-width: 1536px) 900px, (min-width: 768px) 60vw, 100vw"
                style={{ objectPosition: slide.imagePosition ?? "center" }}
                className="object-cover"
              />
              {/* Soft edge so the photo melts into the blue panel. */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-blue-700/60 to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-24 md:bg-gradient-to-r md:from-blue-800/80"
              />
            </div>

            <div className="flex flex-col justify-center px-6 pt-5 pb-14 sm:px-10 md:order-1 md:px-14 md:pb-14">
              <p className="text-xs font-semibold tracking-widest text-blue-100 uppercase">{slide.eyebrow}</p>
              <h2 className="mt-2 text-2xl leading-tight font-bold text-balance md:text-4xl">{slide.title}</h2>
              <p className="mt-2 max-w-md text-sm text-blue-50 md:text-base">{slide.description}</p>
              <Link
                href={slide.href}
                tabIndex={i === index ? 0 : -1}
                className="mt-5 inline-flex h-11 w-fit items-center rounded-lg bg-white px-6 text-sm font-semibold text-blue-700 hover:bg-blue-50"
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

      <div className="absolute bottom-4 left-6 z-10 flex items-center gap-2 sm:left-10 md:left-14">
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
