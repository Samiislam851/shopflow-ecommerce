import type { ComponentProps } from "react";
import Link from "next/link";

const arrow = "col-start-1 row-start-1 size-3.5 transition-transform duration-500 ease-in-out";

/**
 * Call-to-action pill for banners. Pure CSS, driven by the `group` hover/focus state:
 *  - a white spotlight grows out of the arrow chip and the label turns blue,
 *  - the arrow slides out to the top right while a second one slides in from the bottom left,
 *  - a light streak sweeps across every few seconds (hidden for reduced motion, and on hover).
 */
export function CtaLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className="group relative isolate inline-flex h-11 w-fit items-center gap-3 overflow-hidden rounded-full bg-blue-700 pr-1.5 pl-6 text-sm font-medium text-white shadow-[0_12px_30px_-14px] shadow-blue-600 transition-colors duration-300 hover:text-blue-700 focus-visible:text-blue-700"
    >
      {/* Streak: keyframes are in globals.css. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[45%] animate-[shine_4s_cubic-bezier(0.45,0,0.25,1)_0.3s_infinite] bg-gradient-to-r from-transparent via-white/35 to-transparent group-hover:opacity-0 motion-reduce:hidden"
      />
      {/* Spotlight: centred on the arrow chip, scaled up from nothing on hover. */}
      <span
        aria-hidden="true"
        className="absolute top-1/2 right-[1.375rem] -z-10 size-[40rem] translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-white transition-[scale] duration-500 ease-out group-hover:scale-100 group-focus-visible:scale-100"
      />
      {children}
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center overflow-hidden rounded-full bg-white text-blue-700 transition-colors duration-300 group-hover:bg-blue-700 group-hover:text-white group-focus-visible:bg-blue-700 group-focus-visible:text-white"
      >
        <ArrowUpRight className={`${arrow} group-hover:translate-x-[160%] group-hover:-translate-y-[160%] group-focus-visible:translate-x-[160%] group-focus-visible:-translate-y-[160%]`} />
        <ArrowUpRight className={`${arrow} -translate-x-[160%] translate-y-[160%] group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0`} />
      </span>
    </Link>
  );
}

function ArrowUpRight({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  );
}
