import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Arrow, Fx, Move } from '../components/Board';
import { START, courseBySlug, isMine, type Line } from './content';
import { usePace } from './store';
import { moveSound, play } from './sound';

export type Mode = 'learn' | 'recall';
let fxId = 0;

/** Runs one line on the board: whose turn it is, checking moves, hints, replies and effects. */
export function useLine(line: Line, mode: Mode, onFinish: (mistakes: number) => void) {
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

  return {
    ply, at, mistakes, missHere, hint, tip, fx, auto, view, setView, setAuto, setFlip, done, mine, next, guide, them, lastTheirs, lastMine, sprung, restart, askHint,
    board: {
      fen, side: boardSide, movable: (mine && !ghost && view === null && !auto ? (side === 'white' ? 'w' : 'b') : null) as 'w' | 'b' | null, onMove: tryMove,
      lastMove: lm, arrows, glow: mine && hint === 1 && view === null ? next.uci.slice(0, 2) : null, fx, mated, pace, label: line.name,
    },
  };
}
