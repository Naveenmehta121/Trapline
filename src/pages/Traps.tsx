import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MiniBoard } from '../components/Board';
import { Icon, Page, useTitle } from '../components/ui';
import { PATTERNS, courseBySlug, lineKey, moveNo, traps } from '../lib/content';
import { statusOf, useStore } from '../lib/store';

export default function Traps() {
  useTitle('Traps by pattern');
  const [q, setQ] = useSearchParams();
  const groups = useMemo(() => Object.keys(PATTERNS).map((k) => ({ k, list: traps.filter((t) => t.pattern === k) })).filter((g) => g.list.length), []);
  const sel = groups.find((g) => g.k === q.get('p')) ?? groups[0];
  const s = useStore((x) => x);
  return (
    <Page>
      <h1>{traps.length} traps, {groups.length} patterns</h1>
      <p className="lead">The same few ideas win in every opening. Learn a pattern here and you will see it everywhere.</p>
      <div className="tabs" role="group" aria-label="Pattern">
        {groups.map((g) => (
          <button key={g.k} aria-pressed={g === sel} onClick={() => setQ({ p: g.k }, { replace: true })}>
            {g === sel && <motion.i layoutId="tab" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span>{PATTERNS[g.k].name} <small>{g.list.length}</small></span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.section key={sel.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <p className="look">{PATTERNS[sel.k].look}</p>
          <ul className="courses">
            {sel.list.map((t, i) => {
              const m = t.moves[t.mistake ?? t.moves.length - 2], c = courseBySlug.get(t.course)!, st = statusOf(s, t);
              return (
                <motion.li key={lineKey(t)} className="course" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 9) * 0.03 }}>
                  <Link to={`/learn/${t.course}/${t.id}?set=${sel.k}`}>
                    <MiniBoard fen={m.after} side={t.side} mark={m.uci.slice(2, 4)} />
                    <div>
                      <h3>{t.name}{st !== 'new' && <span className="ok"><Icon n="check" size={17} /></span>}</h3>
                      <p>{t.goal}</p>
                      <p className="faint">{c.title}, as {t.side === 'white' ? 'White' : 'Black'}</p>
                      <p className="faint">The mistake: {moveNo(t.mistake ?? t.moves.length - 2)} {m.san}</p>
                    </div>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </motion.section>
      </AnimatePresence>
    </Page>
  );
}
