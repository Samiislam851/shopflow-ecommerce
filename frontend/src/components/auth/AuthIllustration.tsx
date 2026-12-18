/**
 * Placeholder artwork for the side panel: a phone, a watch and a pair of headphones.
 * Swap it for a photo later, e.g. <Image src="/auth/side.jpg" fill alt="" className="object-cover" />.
 */
export function AuthIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true" focusable="false" className={className}>
      <circle cx="200" cy="200" r="170" className="fill-white/5" />
      <circle cx="200" cy="200" r="120" className="stroke-white/15" strokeWidth="2" />

      {/* Headphones */}
      <path d="M70 250v-30a90 90 0 0 1 180 0v30" className="stroke-white/60" strokeWidth="10" strokeLinecap="round" />
      <rect x="52" y="240" width="34" height="62" rx="14" className="fill-blue-300/70" />
      <rect x="234" y="240" width="34" height="62" rx="14" className="fill-blue-300/70" />

      {/* Phone */}
      <rect x="140" y="70" width="130" height="250" rx="26" className="fill-blue-950/60 stroke-white/80" strokeWidth="4" />
      <rect x="152" y="94" width="106" height="190" rx="12" className="fill-blue-400/40" />
      <rect x="187" y="80" width="36" height="6" rx="3" className="fill-white/60" />
      <rect x="164" y="112" width="58" height="8" rx="4" className="fill-white/70" />
      <rect x="164" y="132" width="82" height="8" rx="4" className="fill-white/40" />
      <rect x="164" y="214" width="82" height="52" rx="10" className="fill-white/80" />

      {/* Watch */}
      <rect x="296" y="168" width="52" height="30" rx="8" className="fill-blue-300/60" />
      <rect x="296" y="250" width="52" height="30" rx="8" className="fill-blue-300/60" />
      <rect x="282" y="190" width="80" height="68" rx="18" className="fill-blue-950/70 stroke-white/80" strokeWidth="4" />
      <path d="M322 206v18l12 8" className="stroke-white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
