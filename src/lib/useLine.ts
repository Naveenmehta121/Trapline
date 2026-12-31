import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Arrow, Fx, Move } from '../components/Board';
import { START, courseBySlug, isMine, type Line } from './content';
import { usePace } from './store';
import { moveSound, play } from './sound';
import { ownArrow, whyWrong, type Why } from './why';

export type Mode = 'learn' | 'recall';
let fxId = 0;

/** Runs one line on the board: whose turn it is, checking moves, hints, replies and effects. */
export function useLine(line: Line, mode: Mode, onFinish: (mistakes: number) => void) {
  const pace = usePace();
  const { moves, side } = line;
  const [ply, setPly] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  /** Wrong tries at each move of the line. Kept when the line starts again. */
  const [misses, setMisses] = useState<Record<number, number>>({});
  const [hint, setHint] = useState(0);
  const [wrong, setWrong] = useState<{ san: string; uci: string; why: Why | null } | null>(null);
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

  /** Back to the first move. Slips still count until the line has been finished once. */
  const restart = useCallback(() => {
    if (reported.current) { setMistakes(0); setMisses({}); }
    setPly(0); setHint(0); setWrong(null); setTip(''); setFx(null); setView(null); setAuto(false);
    reported.current = false;
  }, []);

  const advance = useCallback((i: number, byMe: boolean) => {
    const m = moves[i];
    const to = m.uci.slice(2, 4);
    setPly(i + 1); setHint(0); setTip('');
    moveSound(m.san);
    if (byMe) setFx({ kind: 'good', sq: to, id: ++fxId });
  }, [moves]);

  // The opponent answers on their own; in "Show me" the whole line plays itself.
  useEffect(() => {
    if (done || wrong || view !== null || (mine && !auto)) return;
    const afterTrap = ply - 1 === line.mistake;
    const wait = (ply === 0 ? 750 : auto ? (afterTrap ? 1700 : 1050) : 520) * pace;
    const t = setTimeout(() => advance(ply, mine), wait);
    return () => clearTimeout(t);
  }, [ply, mine, done, wrong, view, auto, pace, advance, line.mistake]);

  useEffect(() => {
    if (!done || reported.current) return;
    if (auto) { const t = setTimeout(restart, 1600 * pace); return () => clearTimeout(t); }
    reported.current = true;
    onFinish(mistakes);
    if (!moves.at(-1)?.san.includes('#')) { const t = setTimeout(() => play('win'), 260); return () => clearTimeout(t); }
  }, [done, auto, mistakes, moves, onFinish, pace, restart]);

  const tryMove = (m: Move) => {
    if (!mine || wrong) return;
    const uci = m.from + m.to + (m.promotion ?? '');
    if (uci === next.uci) return advance(ply, true);
    const g = new Chess(next.before);
    const made = g.move(m);
    if (g.isCheckmate() && next.san.includes('#')) return advance(ply, true);
    const other = courseBySlug.get(line.course)?.lines.find((l) => l !== line && l.sans[ply] === made.san && line.sans.slice(0, ply).every((s, i) => l.sans[i] === s));
    if (other) { setTip(`${made.san} is a good move too. It belongs to “${other.name}”. This line plays something else.`); return; }
    setFx({ kind: 'bad', sq: m.to, id: ++fxId });
    play('wrong');
    setMistakes((n) => n + 1); setMisses((x) => ({ ...x, [ply]: (x[ply] ?? 0) + 1 })); setTip('');
    setWrong({ san: made.san, uci, why: null });
    void whyWrong(next.before, uci, next.uci).then((why) => setWrong((w) => (w?.uci === uci ? { ...w, why } : w)));
  };
  const askHint = () => { if (!mine || guide || wrong) return; if (hint === 0) setMistakes((n) => n + 1); setHint((h) => Math.min(2, h + 1)); };

  const showArrow = mine && !wrong && view === null && !auto && (guide || hint >= 2 || (misses[ply] ?? 0) >= 2);
  const arrows: Arrow[] = wrong && view === null ? wrong.why?.arrows ?? [ownArrow(wrong.uci)] : showArrow ? [{ from: next.uci.slice(0, 2), to: next.uci.slice(2, 4), tone: guide ? 'guide' : 'hint' }] : [];
  const at = view ?? ply;
  const fen = at === 0 ? START : moves[at - 1].after;
  const lm = at > 0 ? { from: moves[at - 1].uci.slice(0, 2), to: moves[at - 1].uci.slice(2, 4) } : null;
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
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const them = side === 'white' ? 'Black' : 'White';
  const lastTheirs = ply > 0 && !isMine(side, ply - 1) ? moves[ply - 1] : null;
  const lastMine = !guide && ply > 1 && mine ? moves[ply - 2] : null;
  const sprung = lastTheirs && ply - 1 === line.mistake;

  return {
    ply, at, mistakes, wrong, hint, tip, fx, auto, view, setView, setAuto, setFlip, done, mine, next, guide, them, lastTheirs, lastMine, sprung, restart, askHint,
    board: {
      fen, side: boardSide, movable: (mine && !wrong && view === null && !auto ? (side === 'white' ? 'w' : 'b') : null) as 'w' | 'b' | null, onMove: tryMove,
      lastMove: lm, arrows, glow: mine && hint === 1 && !wrong && view === null ? next.uci.slice(0, 2) : null, fx, mated, pace, label: line.name,
    },
  };
}
