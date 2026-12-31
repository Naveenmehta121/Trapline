import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { Chess, type Square } from 'chess.js';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Side } from '../lib/content';
import { useStore } from '../lib/store';
import { pieceUrl } from './pieces';
import { Icon } from './ui';

export type Move = { from: string; to: string; promotion?: string };
export type Arrow = { from: string; to: string; tone?: 'guide' | 'hint' | 'bad' | 'threat'; /** Shown on the arrow, to give the order of moves. */ n?: number };
/** One-shot effects. Change `id` to play the effect again. */
export type Fx = { kind: 'good' | 'bad'; sq: string; id: number };

const FILES = 'abcdefgh';
const xy = (sq: string, o: Side): [number, number] => {
  const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
  return o === 'white' ? [f, 7 - r] : [7 - f, r];
};
const sqAt = (x: number, y: number, o: Side) =>
  x < 0 || y < 0 || x > 7 || y > 7 ? null : o === 'white' ? `${FILES[x]}${8 - y}` : `${FILES[7 - x]}${y + 1}`;

type P = { id: number; type: string; sq: string };
export function parseFen(fen: string): Map<string, string> {
  const m = new Map<string, string>();
  fen.split(' ')[0].split('/').forEach((row, r) => {
    let f = 0;
    for (const c of row) {
      if (/\d/.test(c)) f += +c;
      else m.set(`${FILES[f++]}${8 - r}`, (c === c.toUpperCase() ? 'w' : 'b') + c.toUpperCase());
    }
  });
  return m;
}
let nextId = 1;
const dist = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(+a[1] - +b[1]));

/** Match pieces between two positions so each one glides to its new square, even across a full reset. */
export function reconcile(prev: P[], fen: string): P[] {
  const want = parseFen(fen);
  const free = new Set(prev);
  const out: P[] = [];
  for (const p of prev) if (want.get(p.sq) === p.type) { out.push(p); free.delete(p); want.delete(p.sq); }
  const take = (sq: string, type: string, ok: (p: P) => boolean) => {
    const best = [...free].filter(ok).sort((a, b) => dist(a.sq, sq) - dist(b.sq, sq))[0];
    if (!best) return false;
    out.push({ id: best.id, type, sq }); free.delete(best); want.delete(sq);
    return true;
  };
  for (const [sq, type] of [...want]) take(sq, type, (p) => p.type === type);
  for (const [sq, type] of [...want]) if (sq[1] === '8' || sq[1] === '1') take(sq, type, (p) => p.type === `${type[0]}P` && dist(p.sq, sq) === 1);
  for (const [sq, type] of want) out.push({ id: nextId++, type, sq });
  return out.sort((a, b) => a.id - b.id);
}

type PieceProps = { p: P; side: Side; grab: boolean; toppled: boolean; drag: { dx: number; dy: number } | null; pace: number };
const GLIDE = [0.25, 0.1, 0.25, 1] as const;
/** Plain, quick movement: a piece slides to its square, and a captured piece is gone when the other one lands. */
const PieceView = memo(function PieceView({ p, side, grab, toppled, drag, pace }: PieceProps) {
  const still = useReducedMotion();
  const [x, y] = xy(p.sq, side);
  const last = useRef(p.sq), held = useRef(false);
  const moved = last.current !== p.sq, dropped = held.current && !drag;
  useEffect(() => { last.current = p.sq; held.current = !!drag; });
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    if (!moved) return;
    setFlying(true);
    const t = setTimeout(() => setFlying(false), 260 * pace);
    return () => clearTimeout(t);
  }, [p.sq]); // eslint-disable-line
  const px = drag ? `calc(${x * 100}% + ${drag.dx}px)` : `${x * 100}%`, py = drag ? `calc(${y * 100}% + ${drag.dy}px)` : `${y * 100}%`;
  return (
    <motion.div className={`pc${grab ? ' grab' : ''}${drag ? ' held' : ''}`}
      style={{ zIndex: drag ? 9 : flying || moved ? 8 : 3, transform: `translate(${px}, ${py})`, transition: drag || still ? 'none' : `transform ${(dropped ? 0.09 : 0.22) * pace}s cubic-bezier(${GLIDE.join()})` }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12 }}
      exit={{ opacity: 0, transition: { duration: 0.05, delay: still ? 0 : 0.14 * pace } }}>
      <img src={pieceUrl[p.type]} alt="" draggable={false} className={toppled ? 'down' : undefined} />
    </motion.div>
  );
});

function ArrowShape({ a, side, numbered }: { a: Arrow; side: Side; numbered: boolean }) {
  const [x1, y1] = xy(a.from, side).map((v) => v + 0.5), [x2, y2] = xy(a.to, side).map((v) => v + 0.5);
  const dx = x2 - x1, dy = y2 - y1;
  const knight = Math.abs(dx * dy) === 2;
  const [cx, cy] = knight ? (Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2]) : [x1, y1];
  const len = Math.hypot(x2 - cx, y2 - cy), ux = (x2 - cx) / len, uy = (y2 - cy) / len;
  const bx = x2 - ux * 0.36, by = y2 - uy * 0.36;
  const sl = Math.hypot(cx - x1, cy - y1) || 1;
  const sx = x1 + (knight ? (cx - x1) / sl : ux) * 0.3, sy = y1 + (knight ? (cy - y1) / sl : uy) * 0.3;
  const d = knight ? `M${sx} ${sy} L${cx} ${cy} L${bx} ${by}` : `M${sx} ${sy} L${bx} ${by}`;
  const head = `${x2},${y2} ${bx - uy * 0.23},${by + ux * 0.23} ${bx + uy * 0.23},${by - ux * 0.23}`;
  const wait = a.n ? a.n * 0.45 : 0, mx = (knight ? cx : (sx + bx) / 2), my = (knight ? cy : (sy + by) / 2);
  return (
    <motion.g className={`arrow ${a.tone ?? 'guide'}`} initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <motion.path d={d} fill="none" strokeWidth={0.17} strokeLinejoin="round" strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: wait, duration: 0.3, ease: [0.3, 0.7, 0.2, 1], opacity: { delay: wait, duration: 0.01 } }} />
      <motion.polygon points={head} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: wait + 0.2, duration: 0.12 }} />
      {a.n && numbered && <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: wait + 0.24, duration: 0.12 }}><circle cx={mx} cy={my} r={0.19} /><text x={mx} y={my + 0.085}>{a.n}</text></motion.g>}
    </motion.g>
  );
}

type Props = {
  fen: string; side?: Side; movable?: 'w' | 'b' | null; onMove?: (m: Move) => void; lastMove?: { from: string; to: string } | null;
  arrows?: Arrow[]; glow?: string | null; fx?: Fx | null; mated?: string | null; label?: string; pace?: number;
};
export default function Board({ fen, side = 'white', movable = null, onMove, lastMove, arrows = [], glow, fx, mated, label = 'Chess board', pace = 1 }: Props) {
  const theme = useStore((s) => s.settings.board);
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [known, setKnown] = useState(fen);
  const [pieces, setPieces] = useState<P[]>(() => reconcile([], fen));
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ sq: string; x: number; y: number; dx: number; dy: number; live: boolean; again: boolean } | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);

  if (known !== fen) {
    setKnown(fen); setPieces(reconcile(pieces, fen)); setSel(null); setPromo(null); setDrag(null);
  }

  const targets = useMemo(() => {
    const m = new Map<string, Map<string, boolean>>();
    if (!movable) return m;
    const g = new Chess(fen);
    if (g.turn() !== movable) return m;
    for (const v of g.moves({ verbose: true })) {
      if (!m.has(v.from)) m.set(v.from, new Map());
      m.get(v.from)!.set(v.to, !!v.captured);
    }
    return m;
  }, [fen, movable]);

  const at = useMemo(() => new Map(pieces.map((p) => [p.sq, p])), [pieces]);
  const checked = useMemo(() => {
    const g = new Chess(fen);
    return g.isCheck() ? g.findPiece({ type: 'k', color: g.turn() })[0] : null;
  }, [fen]);
  const legal = sel ? targets.get(sel) : undefined;

  const attempt = (from: string, to: string) => {
    if (!targets.get(from)?.has(to)) return false;
    setSel(null);
    if (at.get(from)?.type[1] === 'P' && (to[1] === '8' || to[1] === '1')) setPromo({ from, to });
    else onMove?.({ from, to });
    return true;
  };
  const locate = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return sqAt(Math.floor(((e.clientX - r.left) / r.width) * 8), Math.floor(((e.clientY - r.top) / r.height) * 8), side);
  };
  const down = (e: RPE) => {
    if (!movable || promo || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const sq = locate(e);
    if (!sq) return;
    if (targets.has(sq)) {
      e.preventDefault();
      box.current!.setPointerCapture(e.pointerId);
      setDrag({ sq, x: e.clientX, y: e.clientY, dx: 0, dy: 0, live: false, again: sel === sq });
      setSel(sq);
    } else if (sel && !attempt(sel, sq)) setSel(null);
  };
  const move = (e: RPE) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.live || Math.hypot(dx, dy) > 5) setDrag({ ...drag, dx, dy, live: true });
  };
  const up = (e: RPE) => {
    if (!drag) return;
    const sq = locate(e);
    if (drag.live) { if (sq && sq !== drag.sq) attempt(drag.sq, sq); setSel((s) => (sq === drag.sq ? s : null)); }
    else if (drag.again) setSel(null);
    setDrag(null);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step && movable) {
      e.preventDefault(); e.stopPropagation();
      const [x, y] = xy(cursor ?? (side === 'white' ? 'e2' : 'e7'), side);
      setCursor(sqAt(Math.min(7, Math.max(0, x + step[0])), Math.min(7, Math.max(0, y + step[1])), side));
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor && movable) {
      e.preventDefault();
      if (sel && attempt(sel, cursor)) return;
      setSel(targets.has(cursor) && sel !== cursor ? cursor : null);
    } else if (e.key === 'Escape') { setSel(null); setPromo(null); }
  };
  const hover = drag?.live && box.current ? locate({ clientX: drag.x + drag.dx, clientY: drag.y + drag.dy }) : null;
  const names: Record<string, string> = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
  const say = (sq: string | null) => {
    if (!sq) return '';
    const p = at.get(sq)?.type;
    return `${sq}, ${p ? `${p[0] === 'w' ? 'white' : 'black'} ${names[p[1]]}` : 'empty'}${legal?.has(sq) ? ', legal move' : ''}`;
  };

  return (
    <div className={`board ${theme}${movable ? ' live' : ''}`} ref={box} tabIndex={movable ? 0 : -1} role="application"
      aria-label={`${label}. Use arrow keys and Enter to move.`} onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={() => setDrag(null)} onKeyDown={key} onBlur={() => setCursor(null)} onFocus={(e) => { if (e.target.matches(':focus-visible')) setCursor(side === 'white' ? 'e2' : 'e7'); }}>
      <div className="squares">
        {Array.from({ length: 64 }, (_, i) => {
          const x = i % 8, y = Math.floor(i / 8), sq = sqAt(x, y, side)!;
          const cls = ['sq', (x + y) % 2 ? 'dk' : 'lt'];
          if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
          if (sq === sel) cls.push('sel');
          if (sq === glow) cls.push('glow');
          if (sq === checked) cls.push('chk');
          if (sq === hover && legal?.has(sq)) cls.push('over');
          if (sq === cursor) cls.push('cur');
          return (
            <div key={sq} className={cls.join(' ')}>
              {x === 0 && <span className="rk">{sq[1]}</span>}
              {y === 7 && <span className="fl">{sq[0]}</span>}
              {legal?.has(sq) && <i className={legal.get(sq) ? 'cap' : 'dot'} />}
            </div>
          );
        })}
      </div>
      <AnimatePresence initial={false}>
        {pieces.map((p) => (
          <PieceView key={p.id} p={p} side={side} pace={pace} grab={targets.has(p.sq)} toppled={mated === p.sq}
            drag={drag?.live && drag.sq === p.sq ? drag : null} />
        ))}
      </AnimatePresence>
      <svg className="arrows" viewBox="0 0 8 8" aria-hidden>
        <AnimatePresence>{arrows.map((a) => <ArrowShape key={a.from + a.to + side + (a.tone ?? '')} a={a} side={side} numbered={arrows.some((x) => x.n === 2)} />)}</AnimatePresence>
      </svg>
      {fx && !still && (
        <div key={fx.id} className="cell fx" style={{ left: `${xy(fx.sq, side)[0] * 12.5}%`, top: `${xy(fx.sq, side)[1] * 12.5}%` }}>
          <motion.b className={`stamp ${fx.kind}`} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 0.9, times: [0, 0.12, 0.8, 1], delay: 0.12 }}><Icon n={fx.kind === 'good' ? 'check' : 'close'} /></motion.b>
        </div>
      )}
      <AnimatePresence>
        {promo && (
          <motion.div className="promo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) setPromo(null); }}>
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }}>
              {['q', 'n', 'r', 'b'].map((k) => (
                <button key={k} aria-label={`Promote to ${names[k.toUpperCase()]}`} onClick={() => { const m = promo; setPromo(null); onMove?.({ ...m, promotion: k }); }}>
                  <img src={pieceUrl[movable + k.toUpperCase()]} alt="" />
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="sr" aria-live="polite">{say(cursor)}</span>
    </div>
  );
}

/** Light static board for lists. */
export const MiniBoard = memo(function MiniBoard({ fen, side, mark }: { fen: string; side: Side; mark?: string }) {
  const theme = useStore((s) => s.settings.board);
  return (
    <div className={`mini ${theme}`} aria-hidden>
      {mark && <i className="mark" style={{ left: `${xy(mark, side)[0] * 12.5}%`, top: `${xy(mark, side)[1] * 12.5}%` }} />}
      {[...parseFen(fen)].map(([sq, t]) => {
        const [x, y] = xy(sq as Square, side);
        return <img key={sq} src={pieceUrl[t]} alt="" loading="lazy" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} />;
      })}
    </div>
  );
});
