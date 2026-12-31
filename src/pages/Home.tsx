import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import QuickPuzzle from '../components/QuickPuzzle';
import { MiniBoard } from '../components/Board';
import { Count, Icon, Page, useTitle } from '../components/ui';
import { allLines, courseBySlug, courses, lineKey, ordered, traps, type Line } from '../lib/content';
import { dayStreak, dueLines, levelOf, statusOf, useStore } from '../lib/store';
import { CourseCard } from './Openings';

/** Short, forcing traps make the best warm-up. The pick changes once a day. */
const daily = traps.filter((l) => l.mistake !== undefined && l.sans.length - l.mistake <= 9 && (typeof l.eval === 'string' || Math.abs(l.eval) > 2.5));
const FIRST = ['italian-game', 'london-system', 'fried-liver', 'caro-kann', 'queens-gambit-declined', 'survival-kit'];

export default function Home() {
  useTitle('');
  const s = useStore((x) => x);
  const due = dueLines(s).length, streak = dayStreak(s), lvl = levelOf(s.xp);
  const learned = Object.keys(s.lines).length;
  const [offset, setOffset] = useState(0);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const trap: Line = daily[(day * 7 + offset) % daily.length];
  const course = courseBySlug.get(trap.course)!;
  const start = trap.moves[trap.mistake!];
  const active = useMemo(() => courses
    .filter((x) => x.lines.some((l) => s.lines[lineKey(l)]) && x.lines.some((l) => statusOf(s, l) === 'new'))
    .map((x) => ({ c: x, l: ordered(x).find((l) => statusOf(s, l) === 'new')! })).slice(0, 4), [s]);
  const more = useCallback(() => setOffset((o) => o + 1), []);
  const rise = (i: number) => ({ initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const } });

  return (
    <Page className="home">
      <header className="hero">
        {learned ? (
          <>
            <motion.h1 {...rise(0)}>{due ? `${due} ${due === 1 ? 'line is' : 'lines are'} ready to review` : 'What will you spring today?'}</motion.h1>
            <motion.div {...rise(1)} className="row">
              {due > 0 && <Link className="btn go big-btn" to="/review"><Icon n="repeat" />Review now</Link>}
              {active[0] && <Link className={`btn big-btn${due ? '' : ' go'}`} to={`/learn/${active[0].c.slug}/${active[0].l.id}`}><Icon n="play" />Next line in the {active[0].c.title}</Link>}
            </motion.div>
          </>
        ) : (
          <>
            <motion.h1 {...rise(0)}>Learn openings. Spring traps.</motion.h1>
            <motion.p {...rise(1)} className="lead">Play every move on the board, see why it works, and know exactly what to do when your opponent slips. Free, with no account.</motion.p>
            <motion.div {...rise(2)} className="row">
              <Link className="btn go big-btn" to={`/learn/italian-game/${ordered(courseBySlug.get('italian-game')!)[0].id}`}>Play your first line</Link>
              <Link className="btn big-btn" to="/openings">Browse {courses.length} openings</Link>
            </motion.div>
          </>
        )}
      </header>
      <QuickPuzzle key={lineKey(trap)} fen={start.before} moves={trap.moves.slice(trap.mistake!).map((m) => m.uci)} side={trap.side}
        intro={(solved) => (
          <>
            <p className="chips"><span className="chip trap"><Icon n="trap" size={16} />Trap of the day</span><span className="chip">{course.title}</span></p>
            <h1>{solved ? 'Trap sprung' : `${trap.side === 'white' ? 'Black' : 'White'} just played ${start.san}. Punish it.`}</h1>
            <p className="lead">{solved ? trap.takeaway : 'Make your move on the board.'}</p>
          </>
        )}
        after={<><Link className="btn go" to={`/learn/${trap.course}/${trap.id}`}>Learn the whole line</Link><button className="btn" onClick={more}>Another trap</button></>} />

      {learned > 0 ? (
        <section className="today">
          <Link to="/review" className={`tile${due ? ' hot' : ''}`}><b><Count to={due} /></b><span>{due === 1 ? 'line to review' : 'lines to review'}</span><Icon n="repeat" /></Link>
          <Link to="/progress" className="tile" style={{ '--c': 'var(--blaze)' } as React.CSSProperties}><b><Count to={streak} /></b><span>{streak === 1 ? 'day in a row' : 'days in a row'}</span><Icon n="flame" /></Link>
          <Link to="/progress" className="tile" style={{ '--c': 'var(--gold)' } as React.CSSProperties}><b><Count to={lvl.n} /></b><span>level, {lvl.rank}</span><Icon n="star" /></Link>
          <Link to="/sprint" className="tile" style={{ '--c': 'var(--violet)' } as React.CSSProperties}><b><Count to={s.sprintBest} /></b><span>best sprint</span><Icon n="bolt" /></Link>
        </section>
      ) : (
        <ul className="nums">
          <li><b>{courses.length}</b><span>openings</span></li><li><b>{allLines.length}</b><span>playable lines</span></li><li><b>{traps.length}</b><span>traps</span></li><li><b>4,320</b><span>rated puzzles</span></li>
        </ul>
      )}

      {active.length > 0 && (
        <section>
          <div className="head-row"><h2>Keep going</h2></div>
          <ul className="resume">{active.map(({ c, l }) => { const m = l.moves[Math.min(l.sans.length - 1, 9)]; return <li key={c.slug}><Link to={`/learn/${c.slug}/${l.id}`}><MiniBoard fen={m.after} side={c.side} /><span><b>{l.name}</b><small>{c.title}</small></span><Icon n="next" /></Link></li>; })}</ul>
        </section>
      )}
      <section>
        <div className="head-row"><h2>{learned ? 'More openings' : 'Good first openings'}</h2><Link className="btn" to="/openings">See all {courses.length}</Link></div>
        <ul className="courses">
          {(learned ? courses.filter((c) => !c.lines.some((l) => s.lines[lineKey(l)])) : FIRST.map((k) => courseBySlug.get(k)!)).slice(0, 6).map((c, i) => <CourseCard key={c.slug} c={c} i={i} />)}
        </ul>
      </section>
    </Page>
  );
}
