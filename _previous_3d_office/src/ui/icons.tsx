import type { RoomType } from '@/types/config';

type P = { className?: string };

export function RoomIcon({ type, className = 'size-5' }: { type: RoomType } & P) {
  if (type === 'analytics-studio' || type === 'trading-room') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
        <rect x="3" y="12" width="4.5" height="9" rx="1.6" />
        <rect x="9.75" y="7" width="4.5" height="14" rx="1.6" />
        <rect x="16.5" y="3" width="4.5" height="18" rx="1.6" />
      </svg>
    );
  }
  if (type === 'collaboration-room') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
        <path d="M4 3h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H8l-3.5 3v-3.2A3 3 0 0 1 1 11V6a3 3 0 0 1 3-3Z" />
        <path opacity=".65" d="M19 8h1a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3v3l-3.5-3H12a3 3 0 0 1-2.8-2H14a5 5 0 0 0 5-5V8Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M16.6 2.6a2.2 2.2 0 0 1 3.1 0l1.7 1.7a2.2 2.2 0 0 1 0 3.1L9.6 19.2l-5.8 1.6a.6.6 0 0 1-.7-.7l1.6-5.8L16.6 2.6Z" />
      <path opacity=".6" d="m14.5 4.7 4.8 4.8-1.4 1.4-4.8-4.8 1.4-1.4Z" fill="#fff" />
    </svg>
  );
}

export function DoorIcon({ className = 'size-6' }: P) {
  return (
    <svg viewBox="0 0 24 32" className={className} aria-hidden="true">
      <path d="M2 31V12a10 10 0 0 1 20 0v19H2Z" fill="currentColor" opacity=".25" />
      <path d="M4.5 31V12.5a7.5 7.5 0 0 1 15 0V31h-15Z" fill="currentColor" />
      <circle cx="16" cy="20" r="1.4" fill="#fff" />
    </svg>
  );
}

export function SoundIcon({ on, className = 'size-5' }: { on: boolean } & P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3l4.5-4v13L7 14.5H4z" fill="currentColor" />
      {on ? (
        <>
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
          <path d="M18.5 6.5a8 8 0 0 1 0 11" />
        </>
      ) : (
        <path d="m16 9.5 5 5m0-5-5 5" />
      )}
    </svg>
  );
}

export function ThemeIcon({ dark, className = 'size-5' }: { dark: boolean } & P) {
  // shows what you'll switch to: a moon in light mode, a sun in dark mode
  return dark ? (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="2.6" x2="12" y2="4.6" transform={`rotate(${a} 12 12)`} />
      ))}
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a.6.6 0 0 0-.8-.7A9.6 9.6 0 1 0 21.1 15.4a.6.6 0 0 0-.7-.8Z" />
    </svg>
  );
}

export function MenuIcon({ className = 'size-5' }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M5 7h14M5 12h14M5 17h9" />
    </svg>
  );
}

export function CloseIcon({ className = 'size-5' }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ArrowIcon({ className = 'size-5' }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14m-5-5 5 5-5 5" />
    </svg>
  );
}

export function LogoMark({ className = 'size-9' }: P) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="13" fill="#141414" />
      <path d="M11 32V19a9 9 0 0 1 18 0v13z" fill="#ffffff" />
      <path d="M15 32V19.5a5 5 0 0 1 10 0V32z" fill="#8a8a8a" />
      <circle cx="22.4" cy="25" r="1.3" fill="#ffffff" />
    </svg>
  );
}
