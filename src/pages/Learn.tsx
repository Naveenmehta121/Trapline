import { useCallback, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import LinePlayer, { type Mode } from '../components/LinePlayer';
import { Cheer, Icon, Page, Stars, XpBar, useTitle } from '../components/ui';
import { PATTERNS, courseBySlug, evalText, expand, isMine, ordered, type Line, type Side } from '../lib/content';
import { recordRun } from '../lib/store';

export function whenText(d: Date) {
  const h = (d.getTime() - Date.now()) / 36e5;
  if (h < 1) return 'in a few minutes';
  if (h < 20) return 'later today';
  const n = Math.round(h / 24);
  return n <= 1 ? 'tomorrow' : `in ${n} days`;
}

/** What the coach says when a line is finished. Shared by lessons, reviews and practice lines. */
export function Result({ line, mode, mistakes, due, children }: { line: Line; mode: Mode; mistakes: number; due?: Date | null; children: React.ReactNode }) {
  const clean = mistakes === 0;
  return (
    <div className="result">
      {(clean || mode === 'learn') && <Cheer />}
      <Stars n={mode === 'learn' ? 1 : clean ? 3 : mistakes <= 2 ? 2 : 1} />
      <h2>{mode === 'learn' ? 'Line learned' : clean ? 'Perfect recall' : mistakes === 1 ? 'One slip' : `${mistakes} slips`}</h2>
      {line.takeaway && <p className="take">{line.takeaway}</p>}
      {line.goal && <p className="verdict">{evalText(line)}</p>}
      {due && mode === 'recall' && <p className="verdict"><Icon n="clock" size={17} /> You will see this line again {whenText(due)}</p>}
      {due && <XpBar />}
      <div className="row">{children}</div>
    </div>
  );
}
export const playOnUrl = (l: Line) => `/arena?side=${l.side}&line=${l.sans.join('_').replaceAll('#', '').replaceAll('+', '')}`;

export default function Learn() {
  const { slug = '', id = '' } = useParams();
  const [q, setQ] = useSearchParams();
  const nav = useNavigate();
  const course = courseBySlug.get(slug);
  const line = course?.lines.find((l) => l.id === id);
  const mode: Mode = q.get('mode') === 'recall' ? 'recall' : 'learn';
  const [due, setDue] = useState<Date | null>(null);
  const [round, setRound] = useState(0);
  useTitle(line?.name ?? '');
  const next = useMemo(() => {
    if (!course || !line) return undefined;
    const rows = ordered(course);
    return rows[rows.indexOf(line) + 1];
  }, [course, line]);
  const finish = useCallback((m: number) => { if (line) setDue(recordRun(line, m, mode === 'learn')); }, [line, mode]);
  if (!course || !line) return <Navigate to="/openings" replace />;
  const mate = line.sans.at(-1)!.includes('#');

  return (
    <Page className="play focus">
      <LinePlayer key={line.id + mode + round} line={line} mode={mode} onFinish={finish}
        head={
          <header className="lesson-head">
            <Link to={`/opening/${course.slug}`} className="crumb"><Icon n="back" size={18} />{course.title}</Link>
            <h1>{line.name}</h1>
            <div className="chips"><span className={`chip ${line.kind}`}>{line.kind === 'trap' ? PATTERNS[line.pattern!]?.name : 'Theory'}</span><span className="chip">{line.chapter}</span></div>
            <div className="seg" role="group" aria-label="Mode">
              <button aria-pressed={mode === 'learn'} onClick={() => setQ({}, { replace: true })}>Guided</button>
              <button aria-pressed={mode === 'recall'} onClick={() => setQ({ mode: 'recall' }, { replace: true })}><span className="wide-only">From memory</span><span className="phone-only">Memory</span></button>
            </div>
          </header>
        }
        finished={(m, restart) => (
          <Result line={line} mode={mode} mistakes={m} due={due}>
            {mode === 'learn' ? <button className="btn go" onClick={() => setQ({ mode: 'recall' }, { replace: true })}>Now from memory</button>
              : m > 0 ? <button className="btn go" onClick={() => { restart(); setRound((r) => r + 1); }}>Try again</button>
              : next ? <button className="btn go" onClick={() => nav(`/learn/${course.slug}/${next.id}`)}>Next: {next.name}</button>
              : <Link className="btn go" to={`/opening/${course.slug}`}>Back to the course</Link>}
            <button className="btn" onClick={restart}><Icon n="repeat" />Again</button>
            {!mate && <Link className="btn" to={playOnUrl(line)}><Icon n="swords" />Play on</Link>}
          </Result>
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
      return { id: 'free', course: '', side, kind: 'theory', name, pattern: null, goal: '', takeaway: '', eval: 0, chapter: '', sans: moves.map((m) => m.san), moves };
    } catch { return null; }
  }, [text, side, name]);
  const noop = useCallback(() => {}, []);
  const go = (p: Record<string, string>) => setQ({ ...Object.fromEntries(q), ...p }, { replace: true });
  if (!line) return <Page><h1>That line can’t be played</h1><p>The moves are missing or not legal from the starting position.</p><Link className="btn go" to="/library">Open the library</Link></Page>;
  return (
    <Page className="play focus">
      <LinePlayer key={text + side + mode + round} line={line} mode={mode} onFinish={noop}
        head={
          <header className="lesson-head">
            <Link to="/library" className="crumb"><Icon n="back" size={18} />Library</Link>
            <h1>{name}</h1>
            <div className="seg" role="group" aria-label="Mode">
              <button aria-pressed={mode === 'learn'} onClick={() => go({ mode: 'learn' })}>Guided</button>
              <button aria-pressed={mode === 'recall'} onClick={() => go({ mode: 'recall' })}><span className="wide-only">From memory</span><span className="phone-only">Memory</span></button>
            </div>
          </header>
        }
        finished={(m) => (
          <Result line={line} mode={mode} mistakes={m}>
            {mode === 'learn' ? <button className="btn go" onClick={() => go({ mode: 'recall' })}>Now from memory</button> : <button className="btn go" onClick={() => setRound((r) => r + 1)}>Again</button>}
            <button className="btn" onClick={() => go({ side: side === 'white' ? 'black' : 'white' })}>Play the other side</button>
            <Link className="btn" to={playOnUrl(line)}><Icon n="swords" />Play on</Link>
          </Result>
        )} />
    </Page>
  );
}
