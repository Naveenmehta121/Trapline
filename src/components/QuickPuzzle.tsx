import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import { AnimatePresence, motion } from 'motion/react';
import Board, { type Fx, type Move } from './Board';
import { Cheer, Icon } from './ui';
import type { Side } from '../lib/content';
import { usePace } from '../lib/store';
import { moveSound, play } from '../lib/sound';

type Props = {
  fen: string; moves: string[]; side: Side; intro: (solved: boolean) => ReactNode; after: ReactNode;
  onSolved?: (clean: boolean) => void; extra?: ReactNode;
};
let id = 1e6;
/** Plays moves[0] for the opponent, then asks for moves[1], moves[3], ... */
export default function QuickPuzzle({ fen, moves, side, intro, after, onSolved, extra }: Props) {
  const pace = usePace();
  const steps = useMemo(() => {
    const g = new Chess(fen);
    return moves.map((u) => { const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return { u, san: m.san, fen: g.fen() }; });
  }, [fen, moves]);
  const [n, setN] = useState(0);
  const [ghost, setGhost] = useState<{ fen: string; from: string; to: string } | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [miss, setMiss] = useState(0);
  const [here, setHere] = useState(0);
  const [msg, setMsg] = useState('');
  const told = useRef(false);
  const last = moves.length % 2 ? moves.length - 1 : moves.length; // stop after our final move
  const solved = n >= last;
  const mine = !solved && n % 2 === 1;

  const go = () => {
    const s = steps[n];
    if (n === 0) { play('snap'); setFx({ kind: 'trap', sq: s.u.slice(2, 4), id: ++id }); }
    else {
      moveSound(s.san);
      if (s.san.includes('#')) setFx({ kind: 'mate', sq: king(s.fen), id: ++id });
      else if (mine) setFx({ kind: 'good', sq: s.u.slice(2, 4), id: ++id });
    }
    setN(n + 1); setHere(0); setMsg('');
  };
  useEffect(() => {
    if (solved || mine) return;
    const t = setTimeout(go, (n === 0 ? 1050 : 520) * pace);
    return () => clearTimeout(t);
  });
  useEffect(() => {
    if (!solved || told.current) return;
    told.current = true;
    onSolved?.(miss === 0);
    if (!steps[n - 1].san.includes('#')) setTimeout(() => play('win'), 240);
  }, [solved, miss, onSolved, steps, n]);

  const tryMove = (m: Move) => {
    if (!mine || ghost) return;
    const g = new Chess(steps[n - 1].fen);
    const made = g.move(m);
    if (made.lan === moves[n] || (g.isCheckmate() && n === last - 1)) return go();
    setGhost({ fen: g.fen(), from: m.from, to: m.to });
    setFx({ kind: 'bad', sq: m.to, id: ++id });
    play('wrong'); setMiss(miss + 1); setHere(here + 1);
    setMsg(here >= 1 ? 'Follow the arrow and see why it works.' : `${made.san} lets the chance go. Look again.`);
    setTimeout(() => setGhost(null), 460 * pace);
  };
  const cur = ghost?.fen ?? (n ? steps[n - 1].fen : fen);
  const lm = ghost ?? (n ? { from: moves[n - 1].slice(0, 2), to: moves[n - 1].slice(2, 4) } : null);
  return (
    <div className="stage quick">
      <div className="stage-board">
        <Board fen={cur} side={side} movable={mine && !ghost ? (side === 'white' ? 'w' : 'b') : null} onMove={tryMove} lastMove={lm} fx={fx} pace={pace}
          arrows={mine && here >= 2 && !ghost ? [{ from: moves[n].slice(0, 2), to: moves[n].slice(2, 4), tone: 'hint' }] : []}
          glow={mine && here === 1 && !ghost ? moves[n].slice(0, 2) : null} mated={solved && steps[n - 1].san.includes('#') ? king(steps[n - 1].fen) : null} />
      </div>
      <section className="coach">
        <motion.div key={String(solved)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="say">
          {solved && miss === 0 && <Cheer />}
          {intro(solved)}
        </motion.div>
        <AnimatePresence>{msg && !solved && <motion.p className="tip" key={here + n * 10} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{msg}</motion.p>}</AnimatePresence>
        <div className="row">
          {solved ? after : <button className="btn" disabled={!mine || here >= 2} onClick={() => { if (here === 0) setMiss(miss + 1); setHere(here + 1); }}><Icon n="bulb" />{here ? 'Show the move' : 'Hint'}</button>}
        </div>
        {extra}
      </section>
    </div>
  );
}
const king = (fen: string) => new Chess(fen).findPiece({ type: 'k', color: fen.split(' ')[1] as 'w' | 'b' })[0];
