import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { MiniBoard } from '../components/Board';
import TrailMap from '../components/TrailMap';
import { Icon, Meter, Page, useTitle } from '../components/ui';
import { courseBySlug, courses, trail, type Course } from '../lib/content';
import { progressOf, statusOf, useStore } from '../lib/store';

/** The position that best shows the opening: the last move shared by most of its lines. */
const facePly = (c: Course) => {
  const main = trail(c)[0].line;
  let p = 4;
  while (p < 9 && c.lines.filter((l) => l.sans.slice(0, p + 1).join() === main.sans.slice(0, p + 1).join()).length > c.lines.length / 2) p++;
  return main.moves[p - 1];
};
const SOUND: Record<string, string> = { Sound: 'Sound at every level', Playable: 'Playable, a little risky', Risky: 'Risky, best in blitz' };

export function CourseCard({ c, i = 0 }: { c: Course; i?: number }) {
  const s = useStore((x) => x);
  const p = progressOf(s, c);
  const nTraps = c.lines.filter((l) => l.kind === 'trap').length;
  const f = facePly(c);
  return (
    <motion.li className="course" layout="position" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: Math.min(i, 9) * 0.03, duration: 0.25 }}>
      <Link to={`/opening/${c.slug}`}>
        <MiniBoard fen={f.after} side={c.side} mark={f.uci.slice(2, 4)} />
        <div>
          <h3>{c.title}</h3>
          <p>{c.lines.length} lines, {nTraps} {nTraps === 1 ? 'trap' : 'traps'}</p>
          <p className="faint">{c.level}. {SOUND[c.soundness]}</p>
          {p.seen > 0 && <><Meter value={p.known / p.total * 0.6 + p.seen / p.total * 0.4} label={`${p.known} of ${p.total} lines known`} /><p className="faint">{p.seen} of {p.total} learned, {p.known} known</p></>}
        </div>
      </Link>
    </motion.li>
  );
}

export default function Openings() {
  useTitle('Openings');
  const [side, setSide] = useState<'all' | 'white' | 'black'>('all');
  const [level, setLevel] = useState('all');
  const show = (sd: 'white' | 'black') => courses.filter((c) => c.side === sd && (level === 'all' || c.level === level));
  return (
    <Page>
      <h1>Openings</h1>
      <p className="lead">Every line is checked with Stockfish. Pick one for White and one for Black and stay with them for a while.</p>
      <div className="filters">
        <div className="seg" role="group" aria-label="Colour">
          {(['all', 'white', 'black'] as const).map((k) => <button key={k} aria-pressed={side === k} onClick={() => setSide(k)}>{{ all: 'Both', white: 'White', black: 'Black' }[k]}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Level">
          {['all', 'Beginner', 'Intermediate'].map((k) => <button key={k} aria-pressed={level === k} onClick={() => setLevel(k)}>{k === 'all' ? 'All levels' : k}</button>)}
        </div>
      </div>
      {(['white', 'black'] as const).filter((x) => side === 'all' || side === x).map((sd) => (
        <section key={sd}>
          <h2>{sd === 'white' ? 'Play as White' : 'Play as Black'}</h2>
          <ul className="courses">{show(sd).map((c, i) => <CourseCard key={c.slug} c={c} i={i} />)}</ul>
        </section>
      ))}
      <p className="lead">Looking for something else? The <Link to="/library">library</Link> has 3,800 named openings you can play through and drill.</p>
    </Page>
  );
}

export function Opening() {
  const { slug = '' } = useParams();
  const c = courseBySlug.get(slug);
  const s = useStore((x) => x);
  useTitle(c?.title ?? '');
  if (!c) return <Navigate to="/openings" replace />;
  const rows = trail(c).map((r) => r.line);
  const next = rows.find((l) => statusOf(s, l) === 'new');
  const p = progressOf(s, c);
  return (
    <Page>
      <header className="course-head">
        <div>
          <Link to="/openings" className="crumb"><Icon n="back" size={18} />Openings</Link>
          <h1>{c.title}</h1>
          <p className="lead">{c.summary}</p>
          <p className="facts"><span>You play {c.side === 'white' ? 'White' : 'Black'}</span><span>{c.level}</span><span>{SOUND[c.soundness]}</span><span>ECO {c.eco}</span></p>
          <div className="row">
            {next ? <Link className="btn go" to={`/learn/${c.slug}/${next.id}`}>{p.seen ? 'Continue' : 'Start'}: {next.name}</Link>
              : <Link className="btn go" to={`/review?course=${c.slug}`}>Drill all {p.total} lines</Link>}
            {next && p.seen > 0 && <Link className="btn" to={`/review?course=${c.slug}`}><Icon n="repeat" />Drill {p.seen} learned</Link>}
            <Link className="btn" to={`/arena?course=${c.slug}`}><Icon n="swords" />Play it</Link>
            <Link className="btn" to={`/puzzles?opening=${c.slug}`}><Icon n="puzzle" />Puzzles</Link>
          </div>
        </div>
        <ul className="ideas">{c.ideas.map((t) => <li key={t}>{t}</li>)}</ul>
      </header>
      <h2>The lines</h2>
      <p className="lead">Each line branches off where the moves really differ. An orange tooth marks the opponent’s mistake.</p>
      <TrailMap course={c} />
    </Page>
  );
}
