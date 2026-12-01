import { useEffect, useState } from 'react';
import { setDirectorReducedMotion } from '@/components/Scene/director';

function initial(): boolean {
  if (typeof window === 'undefined') return false;
  const param = new URLSearchParams(window.location.search).get('motion');
  if (param === 'reduce') return true;
  if (param === 'full') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Tracks `prefers-reduced-motion` (overridable with ?motion=reduce|full) and informs the director. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(initial);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => {
      const param = new URLSearchParams(window.location.search).get('motion');
      setReduced(param === 'reduce' ? true : param === 'full' ? false : mq.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setDirectorReducedMotion(reduced);
  }, [reduced]);

  return reduced;
}
