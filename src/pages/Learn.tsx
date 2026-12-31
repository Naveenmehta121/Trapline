import { useCallback, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Mode } from '../lib/useLine';
import Lesson, { Rail, Reward, playOnUrl } from '../components/Lesson';
import { Icon, Page, useTitle } from '../components/ui';
import { allLines, courseBySlug, courses, expand, isMine, ordered, traps, type Line, type Side } from '../lib/content';
import { recordRun, statusOf, useStore } from '../lib/store';
import { canLogIn, useUser } from '../lib/account';
import { FREE_LINES } from '../lib/site';
import Login from './Login';

/** What is left for a guest, shown when a line ends. */
function GuestNote() {
  const user = useUser(), used = useStore((s) => Object.keys(s.lines).length), left = FREE_LINES - used;
  if (user || !canLogIn) return null;
  return <p className="guest"><span>{left > 0 ? `${left} ${left === 1 ? 'line' : 'lines'} left as a guest.` : 'That was your last line as a guest.'} A free account opens all {allLines.length}.</span><Link className="b2" to="/signup">Sign up free</Link></p>;
}

export default function Learn() {
  const { slug = '', id = '' } = useParams();
  const [q, setQ] = useSearchParams();
  const nav = useNavigate();
  const course = courseBySlug.get(slug);
  const line = course?.lines.find((l) => l.id === id);
  const mode: Mode = q.get('mode') === 'recall' ? 'recall' : 'learn';
  const [due, setDue] = useState<Date | null>(null);
  const [round, setRound] = useState(0);
  const known = useStore((x) => !!line && statusOf(x, line) === 'known');
  const user = useUser();
  // Lines you have started stay open. Only a new line asks for the account.
  const locked = useStore((x) => canLogIn && !user && !!line && statusOf(x, line) === 'new' && Object.keys(x.lines).length >= FREE_LINES);
  useTitle(line?.name ?? '');
  // From the traps page, "next" stays in the pattern. Otherwise it follows the course, then the next course.
  const set = q.get('set') ?? '';
  const next = useMemo(() => {
    if (!course || !line) return undefined;
    const rows = traps.filter((t) => t.pattern === set), at = rows.indexOf(line);
    if (at >= 0) return rows[(at + 1) % rows.length];
    const own = ordered(course);
    return own[own.indexOf(line) + 1] ?? ordered(courses[(courses.indexOf(course) + 1) % courses.length])[0];
  }, [course, line, set]);
  const goMode = (m: Mode) => setQ({ ...(set ? { set } : {}), ...(m === 'recall' ? { mode: 'recall' } : {}) }, { replace: true });
  const goNext = () => { if (next) nav(`/learn/${next.course}/${next.id}${set ? `?set=${set}` : ''}`); };
  const finish = useCallback((m: number) => { if (line) setDue(recordRun(line, m, mode === 'learn')); }, [line, mode]);
  if (!course || !line) return <Navigate to="/openings" replace />;
  if (locked) return <Login gate />;
  return (
    <Page className="full">
      <Lesson key={line.id + mode + round} line={line} mode={mode} onFinish={finish} known={known} back={set ? { to: `/traps?p=${set}`, label: 'Back to the traps' } : { to: `/opening/${course.slug}`, label: `Back to the ${course.title}` }}
        rail={<Rail course={course} line={line} />} onMode={goMode} onNext={goNext}
        finished={(m, restart) => (
          <Reward line={line} mode={mode} mistakes={m} due={due}>
            {mode === 'learn' ? <button className="b2 main" onClick={() => goMode('recall')}>Now play it from memory</button>
              : m > 0 ? <button className="b2 main" onClick={() => setRound((r) => r + 1)}>Try again</button>
              : <button className="b2 main" onClick={goNext}>Next: {next!.name}</button>}
            {(mode === 'learn' || m === 0) && <button className="b2" onClick={restart}><Icon n="repeat" size={18} />Again</button>}
            {!line.sans.at(-1)!.includes('#') && <Link className="b2" to={playOnUrl(line)}><Icon n="swords" size={18} />Play on</Link>}
            <GuestNote />
          </Reward>
        )} />
    </Page>
  );
}

/** Practise any sequence of moves from the library or a pasted PGN. */
export function FreeLine() {
  const [q, setQ] = useSearchParams();
  const side: Side = q.get('side') === 'black' ? 'black' : 'white';
  const name = q.get('name') || 'Your line';
  const text = q.get('line') ?? '';
  const mode: Mode = q.get('mode') === 'recall' ? 'recall' : 'learn';
  const [round, setRound] = useState(0);
  useTitle(name);
  const line = useMemo<Line | null>(() => {
    try {
      const moves = expand(text.split('_').filter(Boolean));
      if (!moves.some((_, i) => isMine(side, i))) return null;
      return { id: 'free', course: '', side, kind: 'theory', name, pattern: null, goal: '', takeaway: '', eval: 0, chapter: '', adv: [], sans: moves.map((m) => m.san), moves };
    } catch { return null; }
  }, [text, side, name]);
  const noop = useCallback(() => {}, []);
  const go = (p: Record<string, string>) => setQ({ ...Object.fromEntries(q), ...p }, { replace: true });
  if (!line) return <Page><h1>That line can’t be played</h1><p>The moves are missing or not legal from the starting position.</p><Link className="b2 main" to="/library">Open the library</Link></Page>;
  return (
    <Page className="full">
      <Lesson key={text + side + mode + round} line={line} mode={mode} onFinish={noop} back={{ to: '/library', label: 'Back to the library' }} onMode={(m) => go({ mode: m })}
        finished={(m) => (
          <Reward line={line} mode={mode} mistakes={m} scored={false}>
            {mode === 'learn' ? <button className="b2 main" onClick={() => go({ mode: 'recall' })}>Now play it from memory</button> : <button className="b2 main" onClick={() => setRound((r) => r + 1)}>Again</button>}
            <button className="b2" onClick={() => go({ side: side === 'white' ? 'black' : 'white' })}>Play the other side</button>
            <Link className="b2" to={playOnUrl(line)}><Icon n="swords" size={18} />Play on</Link>
          </Reward>
        )} />
    </Page>
  );
}
