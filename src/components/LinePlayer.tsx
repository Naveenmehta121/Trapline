import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import { AnimatePresence, motion } from 'motion/react';
import Board, { type Arrow, type Fx, type Move } from './Board';
import MoveList from './MoveList';
import { Coach, Icon } from './ui';
import { START, courseBySlug, isMine, moveNo, type Line } from '../lib/content';
import { usePace } from '../lib/store';
import { moveSound, play } from '../lib/sound';

export type Mode = 'learn' | 'recall';
type Props = {
  line: Line; mode: Mode; head?: ReactNode;
  onFinish: (mistakes: number) => void;
  /** Shown in the coach panel once the line is complete. */
  finished: (mistakes: number, restart: () => void) => ReactNode;
};
let fxId = 0;

export default function LinePlayer({ line, mode, head, onFinish, finished }: Props) {
  const pace = usePace();
  const { moves, side } = line;
  const [ply, setPly] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [missHere, setMissHere] = useState(0);
  const [hint, setHint] = useState(0);
  const [ghost, setGhost] = useState<{ fen: string; from: string; to: string } | null>(null);
  const [tip, setTip] = useState('');
  const [fx, setFx] = useState<Fx | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  const [flip, setFlip] = useState(false);
  const reported = useRef(false);
  const done = ply >= moves.length;
  const mine = !done && isMine(side, ply);
  const next = moves[ply];
  const guide = mode === 'learn';
  const boardSide = flip ? (side === 'white' ? 'black' : 'white') : side;

  const restart = useCallback(() => {
    setPly(0); setMistakes(0); setMissHere(0); setHint(0); setGhost(null); setTip(''); setFx(null); setView(null); setAuto(false);
    reported.current = false;
  }, []);

  const advance = useCallback((i: number, byMe: boolean) => {
    const m = moves[i];
    const to = m.uci.slice(2, 4);
    setPly(i + 1); setMissHere(0); setHint(0); setTip('');
    if (i === line.mistake) { play('snap'); setFx({ kind: 'trap', sq: to, id: ++fxId }); }
    else {
      moveSound(m.san);
      if (m.san.includes('#')) setFx({ kind: 'mate', sq: new Chess(m.after).findPiece({ type: 'k', color: m.after.split(' ')[1] as 'w' | 'b' })[0], id: ++fxId });
      else if (byMe) setFx({ kind: 'good', sq: to, id: ++fxId });
    }
  }, [moves, line.mistake]);

  // The opponent answers on their own; in "Show me" the whole line plays itself.
  useEffect(() => {
    if (done || ghost || view !== null || (mine && !auto)) return;
    const afterTrap = ply - 1 === line.mistake;
    const wait = (ply === 0 ? 750 : auto ? (afterTrap ? 1700 : 1050) : 520) * pace;
    const t = setTimeout(() => advance(ply, mine), wait);
    return () => clearTimeout(t);
  }, [ply, mine, done, ghost, view, auto, pace, advance, line.mistake]);

  useEffect(() => {
    if (!done || reported.current) return;
    if (auto) { setAuto(false); const t = setTimeout(restart, 1600 * pace); return () => clearTimeout(t); }
    reported.current = true;
    onFinish(mistakes);
    if (!moves.at(-1)?.san.includes('#')) { const t = setTimeout(() => play('win'), 260); return () => clearTimeout(t); }
  }, [done, auto, mistakes, moves, onFinish, pace, restart]);

  const tryMove = (m: Move) => {
    if (!mine || ghost) return;
    const uci = m.from + m.to + (m.promotion ?? '');
    if (uci === next.uci) return advance(ply, true);
    const g = new Chess(next.before);
    const made = g.move(m);
    if (g.isCheckmate() && next.san.includes('#')) return advance(ply, true);
    const other = courseBySlug.get(line.course)?.lines.find((l) => l !== line && l.sans[ply] === made.san && line.sans.slice(0, ply).every((s, i) => l.sans[i] === s));
    setGhost({ fen: g.fen(), from: m.from, to: m.to });
    setFx({ kind: 'bad', sq: m.to, id: ++fxId });
    play('wrong');
    setMistakes((n) => n + 1);
    setMissHere((n) => n + 1);
    setTip(other ? `${made.san} is a good move too. It belongs to “${other.name}”.` : guide ? `In this line you want ${next.san}. Follow the arrow.` : missHere >= 1 ? 'Look at the arrow and play it.' : `${made.san} is not the move here. Try again.`);
    setTimeout(() => setGhost(null), 460 * pace);
  };
  const askHint = () => { if (!mine || guide) return; if (hint === 0) setMistakes((n) => n + 1); setHint((h) => Math.min(2, h + 1)); };

  const showArrow = mine && !ghost && view === null && !auto && (guide || hint >= 2 || missHere >= 2);
  const arrows: Arrow[] = showArrow ? [{ from: next.uci.slice(0, 2), to: next.uci.slice(2, 4), tone: guide ? 'guide' : 'hint' }] : [];
  const at = view ?? ply;
  const fen = ghost?.fen ?? (at === 0 ? START : moves[at - 1].after);
  const lm = ghost ?? (at > 0 ? { from: moves[at - 1].uci.slice(0, 2), to: moves[at - 1].uci.slice(2, 4) } : null);
  const mated = useMemo(() => {
    if (!done || view !== null || !moves.at(-1)?.san.includes('#')) return null;
    const f = moves.at(-1)!.after;
    return new Chess(f).findPiece({ type: 'k', color: f.split(' ')[1] as 'w' | 'b' })[0];
  }, [done, view, moves]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return;
      if (e.key === 'ArrowLeft') setView((v) => Math.max(0, (v ?? ply) - 1));
      else if (e.key === 'ArrowRight') setView((v) => (v === null || v + 1 >= ply ? null : v + 1));
      else if (e.key === 'h') askHint();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const them = side === 'white' ? 'Black' : 'White';
  const lastTheirs = ply > 0 && !isMine(side, ply - 1) ? moves[ply - 1] : null;
  const lastMine = !guide && ply > 1 && mine ? moves[ply - 2] : null;
  const sprung = lastTheirs && ply - 1 === line.mistake;

  return (
    <div className={`stage${ply > 0 ? ' started' : ''}${done && view === null && !auto ? ' done' : ''}`}>
      <div className="stage-board">
        <Board fen={fen} side={boardSide} movable={mine && !ghost && view === null && !auto ? (side === 'white' ? 'w' : 'b') : null} onMove={tryMove}
          lastMove={lm} arrows={arrows} glow={mine && hint === 1 && view === null ? next.uci.slice(0, 2) : null} fx={fx} mated={mated} pace={pace} label={line.name} />
        <div className="track" aria-hidden>
          <motion.i animate={{ scaleX: ply / moves.length }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
          {line.mistake !== undefined && <b style={{ left: `${((line.mistake + 1) / moves.length) * 100}%` }} className={ply > line.mistake ? 'shut' : ''}><Icon n="trap" size={16} /></b>}
        </div>
      </div>
      <section className="coach">
        {head}
        <div className="say" aria-live="polite"><Coach>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={done ? 'done' : view !== null ? 'view' : mine ? `m${ply}` : 'wait'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.17 }}>
              {done ? finished(mistakes, restart) : view !== null ? (
                <>
                  <p className="them">{at === 0 ? 'Starting position' : `${moveNo(at - 1)} ${moves[at - 1].san}`}</p>
                  {at > 0 && moves[at - 1].note && <p>{moves[at - 1].note}</p>}
                  <button className="btn" onClick={() => setView(null)}>Back to the current move</button>
                </>
              ) : mine || auto ? (
                <>
                  {ply === 0 && <p className="goal">{line.goal}</p>}
                  {lastMine?.note && <p className="why mine"><b>{lastMine.san}</b> {lastMine.note}</p>}
                  {sprung && <p className="sprung"><Icon n="trap" size={20} /> {them} stepped into it</p>}
                  {lastTheirs && <p className="them"><b>{them} played {lastTheirs.san}.</b> {lastTheirs.note}</p>}
                  {lastTheirs?.pct && lastTheirs.pct < 97 && <p className="pct" style={{ '--v': `${lastTheirs.pct}%` } as React.CSSProperties}><i />{lastTheirs.pct}% of players choose this</p>}
                  {auto ? <p className="ask">Watching the line</p> : guide ? (
                    <><p className="ask">Play <kbd>{next.san}</kbd></p>{next.note && <p>{next.note}</p>}</>
                  ) : <p className="ask">{sprung ? 'Now punish it' : 'Your move'}</p>}
                </>
              ) : ply === 0 ? <p className="goal">{line.goal}</p> : <><p className="ask dim">{them} is thinking</p><p className="dots" aria-hidden><i /><i /><i /></p></>}
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>
            {tip && !done && <motion.p className="tip" key={tip + missHere} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{tip}</motion.p>}
          </AnimatePresence>
        </Coach></div>
        <MoveList sans={line.sans} shown={ply} at={at} mistake={line.mistake} onPick={(p) => setView(p >= ply ? null : p)} />
        {(!done || view !== null) && <div className="tools">
          {!guide && <button className="btn" onClick={askHint} disabled={!mine || hint >= 2}><Icon n="bulb" />Hint</button>}
          {guide && ply === 0 && !auto && <button className="btn" onClick={() => setAuto(true)}><Icon n="play" />Show me</button>}
          {auto && <button className="btn" onClick={restart}>Stop and play it myself</button>}
          <button className="btn" onClick={restart} disabled={ply === 0}><Icon n="repeat" />Restart</button>
          <button className="btn sq-btn" onClick={() => setFlip((f) => !f)} aria-label="Flip board"><Icon n="flip" /></button>
        </div>}
      </section>
    </div>
  );
}
