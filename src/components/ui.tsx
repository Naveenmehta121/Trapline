import { useEffect, useState, type ReactNode } from 'react';
import { earned, levelOf, useStore } from '../lib/store';
import { metaOf } from '../lib/seo';
import { SITE } from '../lib/site';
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
  skip: <path d="m6 5 8 7-8 7zM18 5v14" />,
  user: <><circle cx="12" cy="8.500" r="3.800" /><path d="M4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6" /></>,
  back: <path d="m15 5-7 7 7 7" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  flip: <path d="M8 4v15m0 0-3.500-3.500M8 19l3.500-3.500M16 20V5m0 0-3.500 3.500M16 5l3.500 3.500" />,
  play: <path d="M8 5.500v13l10.500-6.500z" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 4 4" />,
  clock: <path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm0-12v4l2.500 2M9.500 2.500h5" />,
  flame: <path d="M12 3c.6 3.400 5.500 5.300 5.500 10.400A5.500 5.500 0 0 1 12 19a5.500 5.500 0 0 1-5.500-5.600c0-2.200 1.200-3.600 2.200-4.700.3 1.600 1 2.300 1.900 2.600C10.200 8.300 10.600 5.300 12 3z" />,
  bolt: <path d="M13 3 5.500 13.500H12L11 21l7.500-10.500H12z" />,
  star: <path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z" />,
  heart: <path d="M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 20 9.500C20 15 12 20 12 20z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 4v2.500m0 11V20m8-8h-2.500m-11 0H4m13.700-5.700-1.800 1.800m-7.800 7.800-1.800 1.800m11.400 0-1.800-1.800M8.100 8.100 6.300 6.300" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.600" /></>,
  cards: <path d="M7 8h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM8 5h9" />,
  swords: <path d="M5 4l10 10m-3 3 5-5m-1 3 4 4M19 4 9 14m3 3-5-5m1 3-4 4" />,
};
export const Icon = ({ n, size = 22 }: { n: keyof typeof PATHS | string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PATHS[n]}</svg>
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

export const Meter = ({ value, label, color }: { value: number; label?: string; color?: string }) => (
  <span className="meter" style={color ? ({ '--c': color } as React.CSSProperties) : undefined} role="img" aria-label={label ?? `${Math.round(value * 100)} percent`}>
    <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, value) }} transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.1 }} />
  </span>
);

export const Page = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <motion.main className={`page ${className}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}>{children}</motion.main>
);

const head = (sel: string, tag: string, at: Record<string, string>) => {
  const el = document.head.querySelector(sel) ?? document.head.appendChild(document.createElement(tag));
  for (const k in at) el.setAttribute(k, at[k]);
};
/** Names the tab. Public pages use the same title, description and address that search engines get. */
export function useTitle(t: string) {
  useEffect(() => {
    const base = import.meta.env.BASE_URL, path = base === './' ? location.hash.slice(1).split('?')[0] || '/' : `/${location.pathname.slice(base.length)}`;
    const m = metaOf(path);
    document.title = m && !location.search ? m.title : `${t || 'Learn chess openings'} | Trapline`;
    if (base === './') return;
    head('meta[name=robots]', 'meta', { name: 'robots', content: m ? 'index, follow' : 'noindex' });
    if (!m) { document.head.querySelector('link[rel=canonical]')?.remove(); return; }
    head('meta[name=description]', 'meta', { name: 'description', content: m.description });
    head('link[rel=canonical]', 'link', { rel: 'canonical', href: SITE + path.slice(1) });
  }, [t]);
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

export const Stars = ({ n }: { n: number }) => (
  <p className="stars" role="img" aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((i) => <motion.span key={i} className={i <= n ? 'full' : ''} initial={{ scale: 0, rotate: -50 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 15, delay: 0.12 + i * 0.13 }}><Icon n="star" size={38} /></motion.span>)}
  </p>
);
/** Points earned by the exercise that just ended, and how far the next level is. */
export function XpBar() {
  const xp = useStore((s) => s.xp);
  const l = levelOf(xp);
  return <div className="xp"><b>+{earned} XP</b><Meter value={l.part} label={`Level ${l.n}, ${l.left} of ${l.need} points`} /><span>Level {l.n}</span></div>;
}
