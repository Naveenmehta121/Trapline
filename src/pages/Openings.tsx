import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MiniBoard } from '../components/Board';
import { Icon, Meter, Page, useTitle } from '../components/ui';
import { PATTERNS, chapters, count, courseBySlug, courses, moveNo, ordered, type Course, type Line } from '../lib/content';
import { getState, lineRuns, progressOf, puzzleProgress, statusOf, useStore, type State } from '../lib/store';

/** The position that best shows the opening: the last move shared by most of its lines. */
const facePly = (c: Course) => {
  const main = ordered(c)[0];
  let p = 4;
  while (p < 9 && c.lines.filter((l) => l.sans.slice(0, p + 1).join() === main.sans.slice(0, p + 1).join()).length > c.lines.length / 2) p++;
  return main.moves[p - 1];
};
const SOUND: Record<string, string> = { Sound: 'Sound', Playable: 'A little risky', Risky: 'Risky, best in blitz' };
const Level = ({ c }: { c: Course }) => <><span className={`chip ${c.level === 'Beginner' ? 'beg' : 'int'}`}>{c.level}</span>{c.soundness !== 'Sound' && <span className="chip risk">{SOUND[c.soundness]}</span>}</>;

/** One block per variation, filled as its lines are learned. */
export const Segments = ({ c, s }: { c: Course; s: State }) => {
  const groups = chapters(c), n = c.lines.filter((l) => statusOf(s, l) !== 'new').length;
  return <span className="segbar big" role="img" aria-label={`${n} of ${c.lines.length} lines learned`}>{groups.map((g) => <i key={g.name} style={{ flexGrow: g.lines.length, '--p': g.lines.filter((l) => statusOf(s, l) !== 'new').length / g.lines.length } as React.CSSProperties} />)}</span>;
};

export function CourseCard({ c, i = 0 }: { c: Course; i?: number }) {
  const s = useStore((x) => x);
  const nTraps = c.lines.filter((l) => l.kind === 'trap').length;
  const f = facePly(c);
  return (
    <motion.li className="course" layout="position" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: Math.min(i, 9) * 0.035, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
      <Link to={`/opening/${c.slug}`}>
        <MiniBoard fen={f.after} side={c.side} mark={f.uci.slice(2, 4)} />
        <div>
          <h3>{c.title}</h3>
          <p>{c.summary}</p>
          <div className="chips"><Level c={c} /></div>
          <div className="bot"><span><span>{c.lines.length} lines</span><span className="t-blaze">{count(nTraps, 'trap')}</span></span><Segments c={c} s={s} /></div>
        </div>
      </Link>
    </motion.li>
  );
}

export default function Openings() {
  useTitle('Openings');
  const [side, setSide] = useState<'all' | 'white' | 'black'>('all');
  const [level, setLevel] = useState('all');
  const [q, setQ] = useState('');
  const show = (sd: 'white' | 'black') => courses.filter((c) => c.side === sd && (level === 'all' || c.level === level)
    && q.toLowerCase().split(' ').every((w) => `${c.title} ${c.eco} ${c.summary} ${c.lines.map((l) => l.name).join(' ')}`.toLowerCase().includes(w)));
  const sides = (['white', 'black'] as const).filter((x) => (side === 'all' || side === x) && show(x).length);
  return (
    <Page>
      <h1>Openings</h1>
      <p className="lead">Pick one for White and one for Black and stay with them for a while. Variations follow what players really choose, and Stockfish has checked every line.</p>
      <div className="filters">
        <label className="find"><Icon n="search" /><input id="op-q" type="search" placeholder="Search openings and lines" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search openings and lines" /></label>
        <div className="seg" role="group" aria-label="Colour">
          {(['all', 'white', 'black'] as const).map((k) => <button key={k} aria-pressed={side === k} onClick={() => setSide(k)}>{{ all: 'Both', white: 'White', black: 'Black' }[k]}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Level">
          {['all', 'Beginner', 'Intermediate'].map((k) => <button key={k} aria-pressed={level === k} onClick={() => setLevel(k)}>{k === 'all' ? 'All levels' : k}</button>)}
        </div>
      </div>
      {sides.map((sd) => (
        <section key={sd}>
          <h2>{sd === 'white' ? 'Play as White' : 'Play as Black'}</h2>
          <ul className="courses"><AnimatePresence mode="popLayout">{show(sd).map((c, i) => <CourseCard key={c.slug} c={c} i={i} />)}</AnimatePresence></ul>
        </section>
      ))}
      {!sides.length && <p className="look" style={{ marginTop: 40 }}>Nothing here matches. The <Link to="/library">library</Link> has 3,800 more named openings.</p>}
      <p className="foot">Looking for something else? The <Link to="/library">library</Link> has 3,800 named openings you can play through and drill.</p>
    </Page>
  );
}

const lineAt = (l: Line) => l.moves[l.mistake ?? Math.min(l.moves.length - 1, 13)];
export function Opening() {
  const { slug = '' } = useParams();
  const c = courseBySlug.get(slug);
  const s = useStore((x) => x);
  const [kind, setKind] = useState<'all' | 'theory' | 'trap'>('all');
  const [peek, setPeek] = useState<Line | null>(null);
  const groups = useMemo(() => (c ? chapters(c) : []), [c]);
  useTitle(c?.title ?? '');
  if (!c) return <Navigate to="/openings" replace />;
  const next = groups.flatMap((g) => g.lines).find((l) => statusOf(s, l) === 'new');
  const p = progressOf(s, c), pz = puzzleProgress(getState(), c.slug);
  const f = peek ? lineAt(peek) : facePly(c);
  const modes = [
    { to: next ? `/learn/${c.slug}/${next.id}` : `/review?course=${c.slug}`, icon: 'book', name: p.seen ? (next ? 'Continue learning' : 'All lines learned') : 'Start learning', sub: next ? next.name : 'Drill them all', c: 'var(--brass)', v: p.seen / p.total },
    { to: `/review?course=${c.slug}`, icon: 'repeat', name: 'Practice', sub: p.seen ? `${p.known} of ${p.seen} known by heart` : 'Learn a line first', c: 'var(--teal)', v: p.known / p.total },
    { to: `/sprint?course=${c.slug}`, icon: 'bolt', name: 'Sprint', sub: 'Find moves against the clock', c: 'var(--violet)' },
    { to: `/puzzles?opening=${c.slug}`, icon: 'puzzle', name: 'Puzzles', sub: `${pz.done} of ${pz.total} solved`, c: 'var(--blue)', v: pz.done / pz.total },
    { to: `/arena?course=${c.slug}`, icon: 'swords', name: 'Play', sub: 'The computer knows the book', c: 'var(--gold)' },
  ];
  return (
    <Page>
      <div className="opening">
        <aside>
          <MiniBoard fen={f.after} side={c.side} mark={f.uci.slice(2, 4)} />
          <div className="peek" aria-hidden><b>{peek?.name ?? c.title}</b><small>{peek ? peek.goal : `You play ${c.side === 'white' ? 'White' : 'Black'}. Point at a line to see it.`}</small></div>
        </aside>
        <div>
          <header className="course-head">
            <Link to="/openings" className="crumb"><Icon n="back" size={18} />Openings</Link>
            <h1>{c.title}</h1>
            <p className="lead">{c.summary}</p>
            <div className="chips"><Level c={c} /><span className="chip">ECO {c.eco}</span><span className="chip">{count(c.lines.length, 'line')}</span><span className="chip trap">{count(c.lines.filter((l) => l.kind === 'trap').length, 'trap')}</span></div>
          </header>
          <nav className="modes" aria-label="Ways to train">
            {modes.map((m) => (
              <Link key={m.name} to={m.to} className="mode" style={{ '--c': m.c } as React.CSSProperties}>
                <i><Icon n={m.icon} /></i><b>{m.name}</b><small>{m.sub}</small>{m.v !== undefined && <Meter value={m.v} color={m.c} />}
              </Link>
            ))}
          </nav>
          <ul className="ideas">{c.ideas.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="head-row"><h2>Lines</h2>
            <div className="seg" role="group" aria-label="Show">{(['all', 'theory', 'trap'] as const).map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{{ all: 'All', theory: 'Theory', trap: 'Traps' }[k]}</button>)}</div>
          </div>
          {groups.map((g) => ({ ...g, show: g.lines.filter((l) => kind === 'all' || l.kind === kind) })).filter((g) => g.show.length).map((g) => (
            <section className="chapter" key={g.name}>
              <header><h3>{g.name}</h3><small>{g.lines.filter((l) => statusOf(s, l) !== 'new').length} of {g.lines.length} learned</small></header>
              <ol className="lines">
                {g.show.map((l) => {
                  const st = statusOf(s, l), r = lineRuns(s, l);
                  return (
                    <li key={l.id} onMouseEnter={() => setPeek(l)} onFocus={() => setPeek(l)}>
                      <Link to={`/learn/${c.slug}/${l.id}${st === 'new' ? '' : '?mode=recall'}`}>
                        <span className={`dot-st ${st === 'new' ? l.kind : st}`}><Icon n={st === 'known' ? 'check' : st === 'learning' ? 'repeat' : l.kind === 'trap' ? 'trap' : 'book'} size={16} /></span>
                        <span><b>{l.name}</b><small>{l.mistake !== undefined ? `Punish ${moveNo(l.mistake)} ${l.sans[l.mistake]}` : l.goal}{r ? ` · played ${count(r, 'time')}` : ''}</small></span>
                        <span className={`chip ${l.kind}`}>{l.kind === 'trap' ? PATTERNS[l.pattern!]?.name : `${Math.ceil(l.sans.length / 2)} moves`}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
