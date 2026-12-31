import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import LinePlayerMini from '../components/QuickPuzzle';
import { Count, Icon, Page, useTitle } from '../components/ui';
import { courseBySlug, courses, lineKey, traps, trail, type Line } from '../lib/content';
import { dayStreak, dueLines, statusOf, useStore } from '../lib/store';
import { CourseCard } from './Openings';

/** Short, forcing traps make the best warm-up. The pick changes once a day. */
const daily = traps.filter((l) => l.mistake !== undefined && l.sans.length - l.mistake <= 9 && (typeof l.eval === 'string' || Math.abs(l.eval) > 2.5));

export default function Home() {
  useTitle('');
  const s = useStore((x) => x);
  const due = dueLines(s).length;
  const learned = Object.keys(s.lines).length;
  const [offset, setOffset] = useState(0);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const trap: Line = daily[(day * 7 + offset) % daily.length];
  const course = courseBySlug.get(trap.course)!;
  const start = trap.moves[trap.mistake!];
  const active = useMemo(() => {
    const c = courses.filter((x) => x.lines.some((l) => s.lines[lineKey(l)]) && x.lines.some((l) => statusOf(s, l) === 'new'));
    return c.map((x) => ({ c: x, l: trail(x).map((r) => r.line).find((l) => statusOf(s, l) === 'new')! })).slice(0, 2);
  }, [s]);
  const more = useCallback(() => setOffset((o) => o + 1), []);

  return (
    <Page className="home">
      <LinePlayerMini key={lineKey(trap)} fen={start.before} moves={trap.moves.slice(trap.mistake!).map((m) => m.uci)} side={trap.side}
        intro={(solved) => (
          <>
            <h1>{solved ? 'Trap sprung' : `${trap.side === 'white' ? 'Black' : 'White'} just played ${start.san}. Punish it.`}</h1>
            <p className="lead">{solved ? trap.takeaway : `Today’s trap comes from the ${course.title}. Make your move on the board.`}</p>
          </>
        )}
        after={<><Link className="btn go" to={`/learn/${trap.course}/${trap.id}`}>Learn the whole line</Link><button className="btn" onClick={more}>Another trap</button></>} />

      <section className="today">
        <Link to="/review" className={`tile${due ? ' hot' : ''}`}><b><Count to={due} /></b><span>{due === 1 ? 'line to review' : 'lines to review'}</span><Icon n="next" /></Link>
        <Link to="/progress" className="tile"><b><Count to={dayStreak(s)} /></b><span>{dayStreak(s) === 1 ? 'day in a row' : 'days in a row'}</span><Icon n="next" /></Link>
        <Link to="/sprint" className="tile"><b><Count to={s.sprintBest} /></b><span>best sprint score</span><Icon n="next" /></Link>
      </section>

      {active.length > 0 && (
        <section>
          <h2>Keep going</h2>
          <ul className="resume">{active.map(({ c, l }) => <li key={c.slug}><Link to={`/learn/${c.slug}/${l.id}`}><span><b>{l.name}</b><small>{c.title}</small></span><Icon n="next" /></Link></li>)}</ul>
        </section>
      )}
      <section>
        <h2>{learned ? 'More openings' : 'Good first openings'}</h2>
        <ul className="courses">
          {courses.filter((c) => (learned ? !active.some((a) => a.c === c) && !c.lines.some((l) => s.lines[lineKey(l)]) : ['italian-game', 'london-system', 'fried-liver', 'survival-kit', 'caro-kann', 'queens-gambit-declined'].includes(c.slug))).slice(0, 6).map((c, i) => <CourseCard key={c.slug} c={c} i={i} />)}
        </ul>
        <Link className="btn" to="/openings">See all {courses.length} openings</Link>
      </section>
    </Page>
  );
}
