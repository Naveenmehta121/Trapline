import { useEffect, useState, type ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';

const PATHS: Record<string, ReactNode> = {
  home: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z" />,
  book: <path d="M12 6.5C10 5 7 4.7 4 5v13c3-.3 6 0 8 1.5 2-1.5 5-1.8 8-1.5V5c-3-.3-6 0-8 1.5zm0 0v13" />,
  trap: <><path d="M4 11a8 8 0 0 1 16 0M4 13a8 8 0 0 0 16 0" /><path d="m7.2 10 1.6-2.4 1.6 2.4 1.6-2.4 1.6 2.4 1.6-2.4 1.6 2.4M7.2 14l1.6 2.4 1.6-2.4 1.6 2.4 1.6-2.4 1.6 2.4 1.6-2.4" /></>,
  puzzle: <path d="M9 5a2 2 0 1 1 4 0v1h4a1 1 0 0 1 1 1v4h-1a2 2 0 1 0 0 4h1v4a1 1 0 0 1-1 1h-4v-1a2 2 0 1 0-4 0v1H6a1 1 0 0 1-1-1v-4H4.500a2 2 0 1 1 0-4H5V7a1 1 0 0 1 1-1h3z" />,
  chart: <path d="M5 20v-7m7 7V5m7 15v-10" />,
  repeat: <path d="M5 12a7 7 0 0 1 12-4.900L19 9m0-4v4h-4m4 3a7 7 0 0 1-12 4.900L5 15m0 4v-4h4" />,
  bulb: <path d="M9 18h6m-5 3h4M8.500 14.500A6 6 0 1 1 15.500 14.500c-.7.6-1 1.200-1 2v1.500h-5V16.500c0-.8-.3-1.400-1-2z" />,
  next: <path d="m9 5 7 7-7 7" />,
  back: <path d="m15 5-7 7 7 7" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  flip: <path d="M8 4v15m0 0-3.500-3.500M8 19l3.500-3.500M16 20V5m0 0-3.500 3.500M16 5l3.500 3.500" />,
  play: <path d="M8 5.500v13l10.500-6.500z" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 4 4" />,
  clock: <path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm0-12v4l2.500 2M9.500 2.500h5" />,
  swords: <path d="M5 4l10 10m-3 3 5-5m-1 3 4 4M19 4 9 14m3 3-5-5m1 3-4 4" />,
};
export const Icon = ({ n, size = 22 }: { n: keyof typeof PATHS | string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PATHS[n]}</svg>
);

export const Logo = () => (
  <svg className="logo" viewBox="0 0 44 32" aria-hidden>
    <path d="M3 22c6 0 7-13 14-13" fill="none" stroke="currentColor" strokeWidth="3.400" strokeLinecap="round" strokeDasharray="0.1 6.300" />
    <path d="M17 15a11 11 0 0 1 22 0M17 18a11 11 0 0 0 22 0" fill="none" stroke="var(--blaze)" strokeWidth="3.600" strokeLinecap="round" />
    <path d="m20.500 14 2.500-4 2.500 4 2.500-4 2.500 4 2.500-4 2.500 4M20.500 19l2.500 4 2.500-4 2.500 4 2.500-4 2.500 4 2.500-4" fill="none" stroke="var(--blaze)" strokeWidth="2.200" strokeLinejoin="round" />
  </svg>
);

/** Counts up when the number changes. */
export function Count({ to }: { to: number }) {
  const still = useReducedMotion();
  const [v, setV] = useState(still ? to : 0);
  useEffect(() => {
    if (still) { setV(to); return; }
    const a = animate(0, to, { duration: 0.7, ease: [0.2, 0.8, 0.2, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => a.stop();
  }, [to, still]);
  return <>{v}</>;
}

export const Meter = ({ value, label }: { value: number; label?: string }) => (
  <span className="meter" role="img" aria-label={label ?? `${Math.round(value * 100)} percent`}>
    <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: value }} transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.1 }} />
  </span>
);

export const Page = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <motion.main className={`page ${className}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}>{children}</motion.main>
);

export function useTitle(t: string) {
  useEffect(() => { document.title = t ? `${t} · TrapLine` : 'TrapLine: learn chess openings and traps for free'; }, [t]);
}
/** A sound-synced confetti of small squares for finished lines. */
export function Cheer() {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <div className="cheer" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, d = 70 + Math.random() * 130;
        return <motion.i key={i} className={`c${i % 4}`} initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: Math.cos(a) * d, y: [0, Math.sin(a) * d, Math.sin(a) * d + 120], opacity: [1, 1, 0], rotate: Math.random() * 500 - 250, scale: 0.7 }}
          transition={{ duration: 1.15, times: [0, 0.4, 1], ease: 'easeOut', delay: Math.random() * 0.08 }} />;
      })}
    </div>
  );
}
