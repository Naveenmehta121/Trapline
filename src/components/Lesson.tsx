import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import Board from './Board';
import { Cheer, Count, Icon, Stars } from './ui';
import { Dock, WrongCard } from './Dock';
import { StreakLine } from './Streak';
import Teacher from './Teacher';
import type { Face } from '../lib/coach';
import { rankUrl } from './pieces';
import { PATTERNS, chapters, evalText, isMine, moveNo, type Course, type Line } from '../lib/content';
import { useLine, type Mode } from '../lib/useLine';
import { RANKS, earned, getState, levelOf, statusOf, useStore } from '../lib/store';

type Props = {
  line: Line; mode: Mode; onFinish: (mistakes: number) => void;
  /** The list on the left, when there is one. */
  rail?: ReactNode;
  /** Where the back arrow on phones goes. */
  back: { to: string; label: string };
  onMode?: (m: Mode) => void; known?: boolean;
  /** Goes to the next line. */
  onNext?: () => void;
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
      <div className="acts">{children}</div>
      {scored && <div className="xpline">
        <span><motion.i initial={{ scaleX: up || still ? 0 : was.part }} animate={{ scaleX: l.part }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.45 }} /></span>
        <p><b>{up ? `Level ${l.n} reached` : `Level ${l.n}, ${l.rank}`}</b><small>{nextRank ? `${nextRank[0]} at level ${nextRank[1]}` : 'Highest rank'}</small></p>
      </div>}
      {scored && <StreakLine />}
      {line.adv.length > 0 && <p className="soft">{evalText(line)}.{due && mode === 'recall' ? ` You will see this line again ${whenText(due)}.` : ''}</p>}
    </div>
  );
}

export default function Lesson({ line, mode, rail, back, onFinish, onMode, known, onNext, finished }: Props) {
  const g = useLine(line, mode, onFinish);
  const { ply, at, view, setView, done, mine, auto, guide, them, lastTheirs, lastMine, sprung, tip, wrong } = g;
  const total = line.moves.length, flipped = g.board.side !== line.side;
  const shown = view !== null && at > 0 ? line.moves[at - 1] : null;
  const over = done && view === null && !auto;
  const pct = !!lastTheirs?.pct && lastTheirs.pct < 97 && <span className="pct"> {lastTheirs.pct}% of players choose this.</span>;

  // What the teacher says. While the other side moves, the last words stay in the bubble.
  let id: string, face: Face = 'explain', say: ReactNode;
  const level = useStore((s) => levelOf(s.xp).n), levelBefore = useRef(level);
  useEffect(() => { if (ply === 0) levelBefore.current = levelOf(getState().xp).n; }, [ply]);
  const last = useRef<{ id: string; say: ReactNode } | null>(null);
  const waiting = !wrong && !over && view === null && !mine && !auto;
  if (wrong && view === null) {
    id = `w${wrong.uci}`; face = 'again';
    say = <WrongCard san={wrong.san} why={wrong.why} onRestart={g.restart} />;
  } else if (over) {
    id = 'done'; face = level > levelBefore.current ? 'levelup' : mode === 'learn' ? 'learned' : g.mistakes === 0 ? 'recall' : 'slip';
    say = <><p className="lead">{line.takeaway || 'That is the whole line. Well played.'}</p></>;
  } else if (view !== null) {
    id = `v${at}`;
    say = <div className="split"><p className="now">{shown ? <><b>{moveNo(at - 1)} {shown.san}</b> {shown.note}</> : 'This is the starting position.'}</p><button className="b2" onClick={() => setView(null)}>Back to my move</button></div>;
  } else if (tip) {
    id = `t${ply}${tip}`; face = 'hint';
    say = <p className="now">{tip}</p>;
  } else {
    id = `m${ply}`; face = sprung ? 'trap' : g.hint ? 'hint' : ply < 2 && mine && !auto ? 'hello' : !guide && mine ? 'yourmove' : 'explain';
    say = (
      <>
        {ply === 0 && <p className={mine ? '' : 'lead'}>{line.goal}</p>}
        {sprung && <p className="snap"><Icon n="trap" size={17} />{them} stepped into the trap</p>}
        {lastMine?.note && <p className="theirs"><b>{lastMine.san}.</b> {lastMine.note}</p>}
        {lastTheirs && <p className="theirs"><b>{them} played {lastTheirs.san}.</b> {lastTheirs.note}{pct}</p>}
        {auto ? ply === 0 ? null : !lastTheirs && <p className="now"><b>{line.moves[ply - 1].san}</b> {line.moves[ply - 1].note}</p>
          : mine && <p className="now">{guide ? <><b>Play {g.next.san}.</b> {g.next.note}</> : <b>{sprung ? 'Now punish it.' : 'Your move.'}</b>}</p>}
      </>
    );
  }
  if (waiting && ply > 0 && last.current) { id = last.current.id; face = 'good'; say = <div className="old">{last.current.say}</div>; }
  useEffect(() => { if (!waiting) last.current = { id, say }; });
  return (
    <div className={`lesson${rail ? '' : ' bare'}${over ? ' over' : ''}`}>
      {rail}
      <div className="table-top">
        <Teacher id={id} face={face} quiet={waiting}>{say}</Teacher>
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
        {over ? <div className="talk">{finished(g.mistakes, g.restart)}</div> : line.goal && ply > 0 && <p className="aim"><b>Goal</b>{line.goal}</p>}
        <Sheet line={line} shown={ply} at={at} onPick={(p) => setView(p >= ply ? null : p)} />
        <footer className="side-foot">
          <Dock items={[
            { icon: 'repeat', label: 'Restart', on: g.restart, off: ply === 0 && !wrong, key: 'r' },
            auto ? { icon: 'close', label: 'Stop', on: g.restart } : guide ? { icon: 'play', label: 'Watch', on: () => { g.restart(); g.setAuto(true); } }
              : { icon: 'bulb', label: g.hint ? 'Show it' : 'Hint', on: g.askHint, off: !mine || !!wrong || g.hint >= 2, key: 'h' },
            { icon: 'back', label: 'Back', on: () => setView(Math.max(0, at - 1)), off: at === 0 },
            { icon: 'next', label: 'Forward', on: () => setView(at + 1 >= ply ? null : at + 1), off: view === null },
            { icon: 'flip', label: 'Flip', on: () => g.setFlip((f) => !f), pressed: flipped },
            onNext && { icon: 'skip', label: 'Next line', on: onNext, main: true, key: 'n' },
          ]} />
        </footer>
      </section>
    </div>
  );
}
