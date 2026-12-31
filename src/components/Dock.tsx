import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Icon } from './ui';
import type { Why } from '../lib/why';

export type DockItem = { icon: string; label: string; on: () => void; off?: boolean; pressed?: boolean; main?: boolean; key?: string };
/** The row of controls under every board exercise: an icon with its name below. */
export function Dock({ items }: { items: (DockItem | false | undefined)[] }) {
  const list = items.filter((x): x is DockItem => !!x);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select')) return;
      const hit = list.find((i) => i.key === e.key.toLowerCase() && !i.off);
      if (hit) { e.preventDefault(); hit.on(); }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  });
  return (
    <div className="dock">
      {list.map((i) => (
        <button key={i.icon} className={i.main ? 'main' : undefined} disabled={i.off} aria-pressed={i.pressed} aria-keyshortcuts={i.key} onClick={i.on}>
          <i><Icon n={i.icon} /></i><span>{i.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Shown after a wrong move, next to the arrows on the board. */
export function WrongCard({ san, why, onRestart }: { san: string; why: Why | null; onRestart: () => void }) {
  const go = useRef<HTMLButtonElement>(null);
  // After the click that made the move has finished, so the board does not take the focus back.
  useEffect(() => { const t = setTimeout(() => go.current?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); }, []);
  const answer = why?.arrows.some((a) => a.tone === 'threat');
  return (
    <motion.div className="wrong" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <h2><i><Icon n="close" size={18} /></i>Not {san}</h2>
      {why ? <p>{why.text}</p> : <p className="soft">Checking why…</p>}
      {answer && <p className="key"><span className="k1">Your move</span><span className="k2">The answer</span></p>}
      <button className="b2 main" ref={go} onClick={onRestart}><Icon n="repeat" size={18} />Start again</button>
    </motion.div>
  );
}
