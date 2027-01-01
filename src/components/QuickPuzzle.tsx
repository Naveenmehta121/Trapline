import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import { motion } from 'motion/react';
import Board, { type Arrow, type Fx, type Move } from './Board';
import { Cheer } from './ui';
import { Dock, WrongCard } from './Dock';
import type { Side } from '../lib/content';
import { usePace } from '../lib/store';
import { moveSound, play } from '../lib/sound';
import Teacher from './Teacher';
import type { Face } from '../lib/coach';
import { ownArrow, whyWrong, type Why } from '../lib/why';

type Props = {
  fen: string; moves: string[]; side: Side; intro: (solved: boolean) => ReactNode; after: ReactNode;
  onSolved?: (clean: boolean) => void; extra?: ReactNode; onNext: () => void; nextLabel?: string;
  /** Puts the coach above the board. He says the task, and `done` at the end. */
  coach?: { task: ReactNode; done: ReactNode };
};
let id = 1e6;
/** Plays moves[0] for the opponent, then asks for moves[1], moves[3], ... */
export default function QuickPuzzle({ fen, moves, side, intro, after, onSolved, extra, onNext, nextLabel = 'Next puzzle', coach }: Props) {
  const pace = usePace();
  const steps = useMemo(() => {
    const g = new Chess(fen);
    return moves.map((u) => { const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return { u, san: m.san, fen: g.fen() }; });
  }, [fen, moves]);
  const [n, setN] = useState(0);
  const [wrong, setWrong] = useState<{ san: string; uci: string; why: Why | null } | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [miss, setMiss] = useState(0);
  /** Wrong tries and hints for each step. Kept when the puzzle starts again. */
  const [help, setHelp] = useState<Record<number, number>>({});
  const [flip, setFlip] = useState(false);
  const told = useRef(false);
  const last = moves.length % 2 ? moves.length - 1 : moves.length; // stop after our final move
  const solved = n >= last;
  const mine = !solved && n % 2 === 1;
  const here = help[n] ?? 0;

  const go = () => {
    const s = steps[n];
    moveSound(s.san);
    if (mine) setFx({ kind: 'good', sq: s.u.slice(2, 4), id: ++id });
    setN(n + 1);
  };
  useEffect(() => {
    if (solved || mine) return;
    const t = setTimeout(go, (n === 0 ? 800 : 520) * pace);
    return () => clearTimeout(t);
  });
  useEffect(() => {
    if (!solved || told.current) return;
    told.current = true;
    onSolved?.(miss === 0);
    if (!steps[n - 1].san.includes('#')) setTimeout(() => play('win'), 240);
  }, [solved, miss, onSolved, steps, n]);

  const restart = () => { setN(0); setWrong(null); setFx(null); };
  const tryMove = (m: Move) => {
    if (!mine || wrong) return;
    const before = steps[n - 1].fen, g = new Chess(before), made = g.move(m), uci = made.lan;
    if (uci === moves[n] || (g.isCheckmate() && n === last - 1)) return go();
    setFx({ kind: 'bad', sq: m.to, id: ++id });
    play('wrong'); setMiss(miss + 1); setHelp({ ...help, [n]: here + 1 });
    setWrong({ san: made.san, uci, why: null });
    void whyWrong(before, uci, moves[n]).then((why) => setWrong((w) => (w?.uci === uci ? { ...w, why } : w)));
  };
  const arrow = (u: string): Arrow => ({ from: u.slice(0, 2), to: u.slice(2, 4), tone: 'hint' });
  const cur = n ? steps[n - 1].fen : fen;
  const view: Side = flip ? (side === 'white' ? 'black' : 'white') : side;
  const face: Face = wrong ? 'again' : solved ? (miss ? 'good' : 'solved') : !mine ? (n > 1 ? 'good' : 'ready') : here ? 'hint' : 'yourmove';
  return (
    <div className="stage quick">
      <div className="stage-board">
        {coach && <Teacher id={wrong ? `w${wrong.uci}` : solved ? 'done' : `${n > 2}${here}`} face={face} quiet={!mine && !solved}>
          {wrong ? <WrongCard san={wrong.san} why={wrong.why} onRestart={restart} />
            : solved ? <p className="lead">{coach.done}</p>
            : here && mine ? <p className="now"><b>{here === 1 ? 'Look at the piece that glows.' : 'Follow the arrow.'}</b></p>
            : n > 2 ? <p className="now"><b>Good.</b> Now find the next move.</p>
            : <p className="now">{coach.task}</p>}
        </Teacher>}
        <Board fen={cur} side={view} movable={mine && !wrong ? (side === 'white' ? 'w' : 'b') : null} onMove={tryMove} fx={fx} pace={pace}
          lastMove={n ? { from: moves[n - 1].slice(0, 2), to: moves[n - 1].slice(2, 4) } : null}
          arrows={wrong ? wrong.why?.arrows ?? [ownArrow(wrong.uci)] : mine && here >= 2 ? [arrow(moves[n])] : []}
          glow={mine && here === 1 && !wrong ? moves[n].slice(0, 2) : null} mated={solved && steps[n - 1].san.includes('#') ? king(steps[n - 1].fen) : null} />
      </div>
      <section className="coach">
        {wrong && !coach ? <div className="say"><WrongCard san={wrong.san} why={wrong.why} onRestart={restart} /></div> : (
          <motion.div key={String(solved)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="say">
            {solved && miss === 0 && <Cheer />}
            {intro(solved)}
            {solved && <div className="row">{after}</div>}
          </motion.div>
        )}
        {extra}
        <Dock items={[
          { icon: 'repeat', label: 'Restart', on: restart, off: n <= 1 && !wrong, key: 'r' },
          { icon: 'bulb', label: here ? 'Show it' : 'Hint', on: () => { if (here === 0) setMiss(miss + 1); setHelp({ ...help, [n]: here + 1 }); }, off: !mine || !!wrong || here >= 2, key: 'h' },
          { icon: 'flip', label: 'Flip', on: () => setFlip(!flip), pressed: flip },
          { icon: 'skip', label: nextLabel, on: onNext, main: true, key: 'n' },
        ]} />
      </section>
    </div>
  );
}
const king = (fen: string) => new Chess(fen).findPiece({ type: 'k', color: fen.split(' ')[1] as 'w' | 'b' })[0];
