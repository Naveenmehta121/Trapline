import { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MiniBoard } from './Board';
import { Icon } from './ui';
import { PATTERNS, allLines, courseBySlug, courses } from '../lib/content';

type Hit = { to: string; name: string; sub: string; fen: string; side: 'white' | 'black' };
/** One box that finds any opening, line or trap by name. */
export default function Finder() {
  const nav = useNavigate(), id = useId();
  const [q, setQ] = useState(''), [on, setOn] = useState(0), [open, setOpen] = useState(false);
  const hits = useMemo<Hit[]>(() => {
    const w = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!w.length) return [];
    const has = (t: string) => w.every((x) => t.toLowerCase().includes(x));
    const cs = courses.filter((c) => has(`${c.title} ${c.eco}`)).slice(0, 3).map((c) => ({ to: `/opening/${c.slug}`, name: c.title, sub: `${c.lines.length} lines, you play ${c.side === 'white' ? 'White' : 'Black'}`, fen: c.lines[0].moves[4].after, side: c.side }));
    const ls = allLines.filter((l) => has(`${l.name} ${courseBySlug.get(l.course)!.title} ${l.pattern ? PATTERNS[l.pattern]?.name : ''}`)).sort((a, b) => +has(b.name) - +has(a.name)).slice(0, 6 - cs.length)
      .map((l) => ({ to: `/learn/${l.course}/${l.id}`, name: l.name, sub: `${l.kind === 'trap' ? 'Trap' : 'Line'} in the ${courseBySlug.get(l.course)!.title}`, fen: l.moves.at(-1)!.after, side: l.side }));
    return [...cs, ...ls];
  }, [q]);
  const show = open && q.trim() !== '';
  return (
    <form className="finder" role="search" onSubmit={(e) => { e.preventDefault(); nav(hits[on]?.to ?? '/openings'); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="finder-box">
        <Icon n="search" size={20} />
        <input id="finder" value={q} placeholder="Find an opening or a trap" autoComplete="off" role="combobox" aria-expanded={show} aria-controls={id} aria-label="Find an opening or a trap" aria-activedescendant={show && hits[on] ? `${id}-${on}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOn(0); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOn((i) => Math.min(hits.length - 1, i + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setOn((i) => Math.max(0, i - 1)); }
            else if (e.key === 'Escape') setOpen(false);
          }} />
        <button className="b2 main round" aria-label="Go"><Icon n="next" size={20} /></button>
      </div>
      <AnimatePresence>
        {show && (
          <motion.ul id={id} role="listbox" className="finder-list" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            {hits.map((h, i) => (
              <li key={h.to} id={`${id}-${i}`} role="option" aria-selected={i === on}>
                <button type="button" tabIndex={-1} onMouseEnter={() => setOn(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => nav(h.to)}><MiniBoard fen={h.fen} side={h.side} /><span><b>{h.name}</b><small>{h.sub}</small></span></button>
              </li>
            ))}
            {!hits.length && <li className="none">Nothing found. Try “Sicilian”, “fork” or “queen”.</li>}
          </motion.ul>
        )}
      </AnimatePresence>
    </form>
  );
}
