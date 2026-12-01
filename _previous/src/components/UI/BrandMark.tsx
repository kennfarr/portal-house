import { SITE } from '@/config/portals';

export function BrandGlyph({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M16 2.5v6M16 23.5v6M2.5 16h6M23.5 16h6" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="16" cy="16" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function BrandMark() {
  return (
    <div className="flex items-center gap-3 text-gold">
      <BrandGlyph />
      <div className="leading-none">
        <div className="font-display text-[13px] tracking-display text-bone uppercase">{SITE.brand}</div>
        <div className="label mt-1.5 whitespace-nowrap text-dim">{SITE.tagline}</div>
      </div>
    </div>
  );
}
