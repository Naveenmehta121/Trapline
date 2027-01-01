import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import Board, { type Fx, type Move } from '../components/Board';
import Teacher from '../components/Teacher';
import type { Face } from '../lib/coach';
import { Cheer, Count, Icon, Page, useTitle } from '../components/ui';
import { allLines, courseBySlug, isMine, lineKey, posKey, START, type Line } from '../lib/content';
import { getState, recordSprint, useStore } from '../lib/store';
import { play } from '../lib/sound';

const TIME = 90, LIVES = 3;
type Card = { line: Line; ply: number };
let id = 2e6;

/** Every move any of our lines accepts in a position, so a different correct move is never punished. */
const accepted = (() => {
  let m: Map<string, Set<string>> | undefined;
  return (fen: string, side: string) => {
    if (!m) {
      m = new Map();
      for (const l of allLines) l.moves.forEach((v, i) => {
        if (!isMine(l.side, i)) return;
        const k = l.side + posKey(v.before);
        (m!.get(k) ?? m!.set(k, new Set()).get(k)!).add(v.uci);
      });
    }
    return m.get(side + posKey(fen)) ?? new Set<string>();
  };
})();

export default function Sprint() {
  const [q] = useSearchParams();
  const course = courseBySlug.get(q.get('course') ?? '');
  useTitle(course ? `Sprint: ${course.title}` : 'Sprint');
  const best = useStore((s) => s.sprintBest);
  const pool = useMemo(() => {
    if (course) return course.lines;
    const known = allLines.filter((l) => getState().lines[lineKey(l)]);
    return known.length >= 5 ? known : allLines.filter((l) => courseBySlug.get(l.course)!.level === 'Beginner');
  }, [course]);
  const own = !course && pool.length < allLines.length && pool.every((l) => getState().lines[lineKey(l)]);
  const deal = (): Card => {
    const line = pool[Math.floor(Math.random() * pool.length)];
    const plies = line.sans.map((_, i) => i).filter((i) => isMine(line.side, i) && i >= 3);
    return { line, ply: plies[Math.floor(Math.random() * plies.length)] ?? (line.side === 'white' ? 2 : 1) };
  };
  const [phase, setPhase] = useState<'idle' | 'run' | 'over'>('idle');
  const [card, setCard] = useState<Card>(deal);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [left, setLeft] = useState(TIME);
  const [shown, setShown] = useState<string | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [record, setRecord] = useState(false);
  const [missed, setMissed] = useState<Card[]>([]);
  const end = useRef(0);
  const m = card.line.moves[card.ply];

  useEffect(() => {
    if (phase !== 'run') return;
    const t = setInterval(() => { const s = Math.max(0, (end.current - Date.now()) / 1000); setLeft(s); if (s <= 0) setPhase('over'); }, 100);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => { if (phase === 'over') { const r = recordSprint(score); setRecord(r); play(score ? 'win' : 'wrong'); } }, [phase]); // eslint-disable-line
  const start = () => { end.current = Date.now() + TIME * 1000; setScore(0); setLives(LIVES); setLeft(TIME); setMissed([]); setShown(null); setCard(deal()); setPhase('run'); };

  const onMove = (v: Move) => {
    if (shown) return;
    const uci = v.from + v.to + (v.promotion ?? '');
    const good = accepted(m.before, card.line.side).has(uci);
    setFx({ kind: good ? 'good' : 'bad', sq: v.to, id: ++id });
    play(good ? 'move' : 'wrong');
    setShown(good && uci !== m.uci ? m.before : m.after);
    if (good) { praise.current = (end.current - Date.now()) / 1000; setScore((s) => s + 1); }
    else { setMissed((x) => [...x, card]); setLives((n) => n - 1); }
    const over = !good && lives <= 1;
    setTimeout(() => { setShown(null); if (over) setPhase('over'); else setCard(deal()); }, good ? 330 : 1100);
  };
  const bad = fx?.kind === 'bad' && !!shown;
  // He smiles for a moment after a right answer, even though the next position is already there.
  const praise = useRef(0), happy = phase === 'run' && !bad && praise.current - left < 0.9 && score > 0;
  const where = courseBySlug.get(card.line.course)!.title;
  const face: Face = phase === 'idle' ? 'hello' : phase === 'over' ? (record ? 'won' : score ? 'ready' : 'again') : bad ? 'slip' : left <= 15 ? 'hurry' : happy ? 'good' : 'ready';
  const says = phase === 'idle' ? <p className="now"><b>{TIME} seconds, three chances.</b> Positions from {course ? 'this opening' : own ? 'the lines you have learned' : 'the beginner courses'} appear one after another. Play the book move.</p>
    : phase === 'over' ? <p className="lead">{record ? 'Your best sprint so far. Well played.' : missed.length ? 'Look at the positions you missed, then run again.' : 'Good run. Try to beat your best.'}</p>
    : <p className="now"><b>{bad ? `It was ${m.san}.` : `Find ${card.line.side === 'white' ? 'White' : 'Black'}’s move.`}</b> {where}</p>;
  const prev = card.ply > 0 ? card.line.moves[card.ply - 1] : null;
  return (
    <Page className="play sprint">
      <div className="stage quick">
        <div className="stage-board">
          <Teacher id={phase} face={face} quiet={phase === 'run'}>{says}</Teacher>
          <Board fen={phase === 'idle' ? START : shown ?? m.before} side={phase === 'idle' ? 'white' : card.line.side} movable={phase === 'run' && !shown ? (card.line.side === 'white' ? 'w' : 'b') : null}
            onMove={onMove} pace={0.6} fx={fx} lastMove={phase === 'idle' ? null : bad ? { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4) } : prev && { from: prev.uci.slice(0, 2), to: prev.uci.slice(2, 4) }}
            arrows={bad ? [{ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), tone: 'hint' }] : []} />
          <div className="track time" aria-hidden><i style={{ transform: `scaleX(${phase === 'run' ? left / TIME : 1})` }} /></div>
        </div>
        <section className="coach">
          {phase === 'run' ? (
            <div className="hud">
              <p className="big"><AnimatePresence mode="popLayout"><motion.b key={score} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -26, opacity: 0 }} transition={{ type: 'spring', stiffness: 480, damping: 28 }}>{score}</motion.b></AnimatePresence></p>
              <p className="lives" aria-label={`${lives} chances left`}>{Array.from({ length: LIVES }, (_, i) => <i key={i} className={i < lives ? '' : 'gone'}><Icon n="heart" /></i>)}<span>{Math.ceil(left)} seconds</span></p>
            </div>
          ) : phase === 'over' ? (
            <div className="result">
              {record && <Cheer />}
              <h1>{record ? 'New best' : 'Sprint over'}</h1>
              <p className="big"><Count to={score} /></p>
              <p className="lead">{score === 1 ? 'correct move' : 'correct moves'}. Your best is {Math.max(best, score)}.</p>
              <div className="row"><button className="btn go" onClick={start}>Run again</button></div>
              {missed.length > 0 && <><h3>Worth another look</h3><ul className="resume">{missed.map((c, i) => <li key={i}><Link to={`/learn/${c.line.course}/${c.line.id}`}><span><b>{c.line.name}</b><small>{courseBySlug.get(c.line.course)!.title}</small></span><Icon n="next" /></Link></li>)}</ul></>}
            </div>
          ) : (
            <>
              <h1>{course ? `${course.title} sprint` : 'Sprint'}</h1>
              <p className="verdict">Your best: {best}</p>
              <div className="row"><button className="btn go big-btn" onClick={start}><Icon n="bolt" />Start</button></div>
            </>
          )}
        </section>
      </div>
    </Page>
  );
}
