import { useCallback, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Mode } from '../lib/useLine';
import Lesson, { Rail, Reward, playOnUrl } from '../components/Lesson';
import { Icon, Page, useTitle } from '../components/ui';
import { courseBySlug, expand, isMine, ordered, type Line, type Side } from '../lib/content';
import { recordRun, statusOf, useStore } from '../lib/store';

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
  useTitle(line?.name ?? '');
  const next = useMemo(() => {
    if (!course || !line) return undefined;
    const rows = ordered(course);
    return rows[rows.indexOf(line) + 1];
  }, [course, line]);
  const finish = useCallback((m: number) => { if (line) setDue(recordRun(line, m, mode === 'learn')); }, [line, mode]);
  if (!course || !line) return <Navigate to="/openings" replace />;
  return (
    <Page className="full">
      <Lesson key={line.id + mode + round} line={line} mode={mode} onFinish={finish} known={known} back={{ to: `/opening/${course.slug}`, label: `Back to the ${course.title}` }}
        rail={<Rail course={course} line={line} />} onMode={(m) => setQ(m === 'recall' ? { mode: 'recall' } : {}, { replace: true })}
        finished={(m, restart) => (
          <Reward line={line} mode={mode} mistakes={m} due={due}>
            {mode === 'learn' ? <button className="b2 main" onClick={() => setQ({ mode: 'recall' }, { replace: true })}>Now play it from memory</button>
              : m > 0 ? <button className="b2 main" onClick={() => setRound((r) => r + 1)}>Try again</button>
              : next ? <button className="b2 main" onClick={() => nav(`/learn/${course.slug}/${next.id}`)}>Next: {next.name}</button>
              : <Link className="b2 main" to={`/opening/${course.slug}`}>Back to the {course.title}</Link>}
            {(mode === 'learn' || m === 0) && <button className="b2" onClick={restart}><Icon n="repeat" size={18} />Again</button>}
            {!line.sans.at(-1)!.includes('#') && <Link className="b2" to={playOnUrl(line)}><Icon n="swords" size={18} />Play on</Link>}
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
