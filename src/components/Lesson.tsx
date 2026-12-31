import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Board from './Board';
import { Cheer, Count, Icon, Stars } from './ui';
import { rankUrl } from './pieces';
import { PATTERNS, chapters, evalText, isMine, moveNo, type Course, type Line } from '../lib/content';
import { useLine, type Mode } from '../lib/useLine';
import { RANKS, earned, levelOf, statusOf, useStore } from '../lib/store';

type Props = {
  line: Line; mode: Mode; onFinish: (mistakes: number) => void;
  /** The list on the left, when there is one. */
  rail?: ReactNode;
  /** Where the back arrow on phones goes. */
  back: { to: string; label: string };
  onMode?: (m: Mode) => void; known?: boolean;
  finished: (mistakes: number, restart: () => void) => ReactNode;
};
/** When a line comes back, in plain words. */
function whenText(d: Date) {
  const h = (d.getTime() - Date.now()) / 36e5;
  if (h < 1) return 'in a few minutes';
  if (h < 20) return 'later today';
  const n = Math.round(h / 24);
  return n <= 1 ? 'tomorrow' : `in ${n} days`;
}
export const playOnUrl = (l: Line) => `/arena?side=${l.side}&line=${l.sans.join('_').replaceAll('#', '').replaceAll('+', '')}`;
const words = (l: Line) => PATTERNS[l.pattern!]?.name ?? 'Trap';

/** Every line of the opening, so you always see where you are. */
export function Rail({ course, line }: { course: Course; line: Line }) {
  const s = useStore((x) => x);
  const groups = useMemo(() => chapters(course), [course]);
  const box = useRef<HTMLDivElement>(null);
  const known = course.lines.filter((l) => statusOf(s, l) !== 'new').length;
  useEffect(() => {
    const el = box.current, on = el?.querySelector<HTMLElement>('[aria-current]');
    if (el && on) el.scrollTop = on.offsetTop - el.clientHeight / 2;
  }, [line]);
  return (
    <aside className="rail">
      <header><Link to={`/opening/${course.slug}`}><Icon n="back" size={18} />{course.title}</Link>
        <span className="segbar" role="img" aria-label={`${known} of ${course.lines.length} lines learned`}>{course.lines.map((l, i) => <i key={l.id} className={i < known ? 'on' : ''} />)}</span>
        <small>{known} of {course.lines.length} lines learned</small></header>
      <div className="rail-list" ref={box}>
        {groups.map((g) => (
          <details key={g.name} open={g.lines.includes(line)}>
            <summary><span>{g.name}</span><small>{g.lines.length}</small></summary>
            <ul>{g.lines.map((l) => {
              const st = statusOf(s, l);
              return <li key={l.id}><Link to={`/learn/${course.slug}/${l.id}`} aria-current={l === line ? 'page' : undefined} replace>
                <i className={`st ${st}`}>{st === 'new' ? null : <Icon n="check" size={12} />}</i><span>{l.name}</span>{l.kind === 'trap' && <Icon n="trap" size={16} />}</Link></li>;
            })}</ul>
          </details>
        ))}
      </div>
    </aside>
  );
}

/** Who is better, after the move on the board. It jumps when a trap closes. */
function Advantage({ line, at, flip }: { line: Line; at: number; flip: boolean }) {
  const v = at ? line.adv[at - 1] ?? 0 : 2;
  const white = Math.abs(v) > 900 ? (v > 0 ? 100 : 0) : 100 / (1 + Math.exp(-v / 26));
  const mine = line.side === 'white' ? v : -v;
  const text = Math.abs(v) > 900 ? 'Mate' : `${mine > 0 ? '+' : mine < 0 ? '−' : ''}${(Math.abs(mine) / 10).toFixed(1)}`;
  return (
    <div className={`adv${flip ? ' flip' : ''}`} role="img" aria-label={`Advantage for you: ${text}`}>
      <span><motion.i initial={false} animate={{ scaleY: white / 100 }} transition={{ type: 'spring', stiffness: 130, damping: 17 }} /></span>
      <b className={mine >= 100 || mine > 25 ? 'up' : ''}>{text}</b>
    </div>
  );
}

function Sheet({ line, shown, at, onPick }: { line: Line; shown: number; at: number; onPick: (p: number) => void }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current, on = el?.querySelector<HTMLElement>('.on');
    if (el && on) el.scrollTo({ top: on.offsetTop - el.clientHeight / 2 + 16, behavior: 'smooth' });
  }, [at]);
  const cell = (p: number) => p < shown ? <button className={`${p === at - 1 ? 'on' : ''}${p === line.mistake ? ' slip' : ''}`} onClick={() => onPick(p + 1)}>{line.sans[p]}{p === line.mistake ? '?' : ''}</button> : <span />;
  return (
    <ol className="sheet" ref={ref} aria-label="Moves played">
      {Array.from({ length: Math.ceil(shown / 2) }, (_, i) => <li key={i}><small>{i + 1}</small>{cell(i * 2)}{cell(i * 2 + 1)}</li>)}
    </ol>
  );
}

export function Reward({ mode, mistakes, line, due, scored = true, children }: { mode: Mode; mistakes: number; line: Line; due?: Date | null; scored?: boolean; children: ReactNode }) {
  const xp = useStore((s) => s.xp), l = levelOf(xp), was = levelOf(Math.max(0, xp - earned)), still = useReducedMotion();
  const clean = mistakes === 0, up = l.n > was.n;
  const nextRank = RANKS.find(([, at]) => at > l.n);
  return (
    <div className="reward">
      <div className="reward-top">
        {(clean || mode === 'learn') && <Cheer />}
        <motion.span className="medal" initial={still ? false : { y: 46, scale: 0.4, rotate: -16, opacity: 0 }} animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 210, damping: 13, delay: 0.08 }}>
          <img src={rankUrl[l.rank === 'Knight' ? 'N' : l.rank[0]]} alt="" />
        </motion.span>
        <div>
          <Stars n={mode === 'learn' ? 1 : clean ? 3 : mistakes <= 2 ? 2 : 1} />
          <h2>{mode === 'learn' ? 'Line learned' : clean ? 'Perfect recall' : mistakes === 1 ? 'One slip' : `${mistakes} slips`}</h2>
          {scored && <p className="gain">+<Count to={earned} /> XP</p>}
        </div>
      </div>
      {scored && <div className="xpline">
        <span><motion.i initial={{ scaleX: up || still ? 0 : was.part }} animate={{ scaleX: l.part }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.45 }} /></span>
        <p><b>{up ? `Level ${l.n} reached` : `Level ${l.n}, ${l.rank}`}</b><small>{nextRank ? `${nextRank[0]} at level ${nextRank[1]}` : 'Highest rank'}</small></p>
      </div>}
      {line.takeaway && <p className="take">{line.takeaway}</p>}
      {line.adv.length > 0 && <p className="soft">{evalText(line)}.{due && mode === 'recall' ? ` You will see this line again ${whenText(due)}.` : ''}</p>}
      <div className="acts">{children}</div>
    </div>
  );
}

export default function Lesson({ line, mode, rail, back, onFinish, onMode, known, finished }: Props) {
  const g = useLine(line, mode, onFinish);
  const { ply, at, view, setView, done, mine, auto, guide, them, lastTheirs, lastMine, sprung, tip, missHere } = g;
  const total = line.moves.length, flipped = g.board.side !== line.side;
  const shown = view !== null && at > 0 ? line.moves[at - 1] : null;
  const state = done && view === null ? 'done' : view !== null ? `v${at}` : mine || auto ? `m${ply}` : 'wait';
  return (
    <div className={`lesson${rail ? '' : ' bare'}${done && view === null && !auto ? ' over' : ''}`}>
      {rail}
      <div className="table-top">
        {line.adv.length > 0 && <Advantage line={line} at={at} flip={g.board.side === 'black'} />}
        <div className="table-board"><Board {...g.board} /></div>
        <div className="steps" role="img" aria-label={`Move ${Math.min(ply + 1, total)} of ${total}`}>
          {line.moves.map((_, i) => <i key={i} className={`${i < ply ? 'on' : ''}${i === line.mistake ? ' tr' : ''}${isMine(line.side, i) ? '' : ' op'}`} />)}
        </div>
      </div>
      <section className="side">
        <header className="side-head">
          <Link className="only-phone" to={back.to} aria-label={back.label}><Icon n="back" /></Link>
          <p className="kind">{line.kind === 'trap' ? <><Icon n="trap" size={17} />{words(line)}</> : <><Icon n="book" size={17} />{line.course ? 'Theory' : 'Your line'}</>}{line.chapter && <span>{line.chapter}</span>}</p>
          <h1>{line.name}</h1>
          {onMode && <div className="switch" role="group" aria-label="Mode">
            <button aria-pressed={mode === 'learn'} onClick={() => onMode('learn')}>Learn it</button>
            <button aria-pressed={mode === 'recall'} onClick={() => onMode('recall')}>From memory{known && <Icon n="check" size={15} />}</button>
          </div>}
        </header>
        <div className="talk" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              {done && view === null && !auto ? (
                finished(g.mistakes, g.restart)
              ) : view !== null ? (
                <><p className="move">{shown ? <><small>{moveNo(at - 1)}</small>{shown.san}</> : 'Starting position'}</p>{shown?.note && <p>{shown.note}</p>}<button className="b2" onClick={() => setView(null)}>Back to the current move</button></>
              ) : mine || auto ? (
                <>
                  {ply === 0 && line.goal && <p className="goal">{line.goal}</p>}
                  {lastMine?.note && <p className="soft"><b>{lastMine.san}</b> {lastMine.note}</p>}
                  {lastTheirs && (
                    <div className={`theirs${sprung ? ' slip' : ''}`}>
                      {sprung && <p className="snap"><Icon n="trap" size={18} />{them} stepped into it</p>}
                      <p><b>{them} played {lastTheirs.san}.</b> {lastTheirs.note}</p>
                      {!!lastTheirs.pct && lastTheirs.pct < 97 && <p className="often" style={{ '--v': `${lastTheirs.pct}%` } as CSSProperties}><i />{lastTheirs.pct}% of players choose this</p>}
                    </div>
                  )}
                  {auto ? <p className="soft">Watching the line. It starts again when it ends.</p> : guide ? (
                    <div className="yours"><p className="move"><small>Play</small>{g.next.san}</p>{g.next.note && <p>{g.next.note}</p>}</div>
                  ) : <p className="move">{sprung ? 'Now punish it' : 'Your move'}</p>}
                </>
              ) : ply === 0 ? <p className="goal">{line.goal}</p> : <p className="soft waiting"><i /><i /><i /><span className="sr">{them} is thinking</span></p>}
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>{tip && !done && <motion.p className="nudge" key={tip + missHere} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{tip}</motion.p>}</AnimatePresence>
        </div>
        <Sheet line={line} shown={ply} at={at} onPick={(p) => setView(p >= ply ? null : p)} />
        <footer className="side-foot">
          <button className="b2 round" aria-label="Previous move" disabled={at === 0} onClick={() => setView(Math.max(0, at - 1))}><Icon n="back" size={20} /></button>
          <button className="b2 round" aria-label="Next move" disabled={view === null} onClick={() => setView(at + 1 >= ply ? null : at + 1)}><Icon n="next" size={20} /></button>
          {auto ? <button className="b2 grow" onClick={g.restart}>Stop and play it myself</button>
            : guide ? (ply === 0 ? <button className="b2 grow" onClick={() => g.setAuto(true)}><Icon n="play" size={18} />Show me</button> : <button className="b2 grow" onClick={g.restart}><Icon n="repeat" size={18} />Start again</button>)
            : <button className="b2 grow" disabled={!mine || g.hint >= 2} onClick={g.askHint}><Icon n="bulb" size={18} />{g.hint ? 'Show the move' : 'Hint'}</button>}
          {!guide && <button className="b2 round" aria-label="Restart" disabled={ply === 0} onClick={g.restart}><Icon n="repeat" size={20} /></button>}
          <button className="b2 round" aria-label="Flip board" aria-pressed={flipped} onClick={() => g.setFlip((f) => !f)}><Icon n="flip" size={20} /></button>
        </footer>
      </section>
    </div>
  );
}
