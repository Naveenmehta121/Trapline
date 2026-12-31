import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LinePlayer from '../components/LinePlayer';
import { Icon, Meter, Page, useTitle } from '../components/ui';
import { courseBySlug, courses, lineByKey, type Line } from '../lib/content';
import { dueLines, getState, recordRun, statusOf, useStore } from '../lib/store';
import { Result } from './Learn';

const shuffle = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

/** The queue is fixed when the page opens. Lines you miss come back at the end. */
export default function Review() {
  const [q] = useSearchParams();
  const course = courseBySlug.get(q.get('course') ?? '');
  useTitle(course ? `Drill: ${course.title}` : 'Review');
  const [queue, setQueue] = useState<Line[]>(() => {
    const s = getState();
    return course ? shuffle(course.lines.filter((l) => statusOf(s, l) !== 'new')) : dueLines(s).slice(0, 20);
  });
  const [i, setI] = useState(0);
  const [due, setDue] = useState<Date | null>(null);
  const [clean, setClean] = useState(0);
  const line = queue[i];
  const upcoming = useStore((s) => {
    const next = Object.entries(s.lines).filter(([k]) => lineByKey.has(k)).map(([, r]) => +new Date(r.card.due)).sort((a, b) => a - b)[0];
    return next ?? 0;
  });
  const finish = useCallback((m: number) => {
    if (!line) return;
    setDue(recordRun(line, m, false));
    if (m === 0) setClean((c) => c + 1);
    else setQueue((qq) => (qq.filter((l) => l === line).length < 3 ? [...qq, line] : qq));
  }, [line]);

  if (!line) {
    const did = i > 0;
    const first = courses[0];
    return (
      <Page className="center">
        <h1>{did ? 'Session finished' : upcoming ? 'Nothing is due right now' : 'Your reviews will show up here'}</h1>
        <p>{did ? `You played ${i} ${i === 1 ? 'line' : 'lines'}, ${clean} without a slip.`
          : upcoming ? `The next line is due ${new Date(upcoming).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })}. Learn something new in the meantime.`
          : 'Learn a line and TrapLine brings it back just before you would forget it.'}</p>
        <div className="row mid">
          <Link className="btn go" to={course ? `/opening/${course.slug}` : upcoming ? '/openings' : `/learn/${first.slug}/${first.lines[0].id}`}>{course ? 'Back to the course' : upcoming ? 'Choose an opening' : 'Learn your first line'}</Link>
          <Link className="btn" to="/puzzles">Solve puzzles</Link>
        </div>
      </Page>
    );
  }
  return (
    <Page className="play focus">
      <LinePlayer key={i} line={line} mode="recall" onFinish={finish}
        head={
          <header className="lesson-head">
            <span className="crumb">{course ? 'Drill' : 'Review'}: {i + 1} of {queue.length}</span>
            <h1>{line.name}</h1>
            <p className="sub">{courseBySlug.get(line.course)!.title}</p>
            <Meter value={i / queue.length} />
          </header>
        }
        finished={(m) => (
          <Result line={line} mode="recall" mistakes={m} due={due}>
            <button className="btn go" autoFocus onClick={() => { setDue(null); setI(i + 1); }}>{i + 1 < queue.length ? 'Next line' : 'Finish'}<Icon n="next" /></button>
          </Result>
        )} />
    </Page>
  );
}
