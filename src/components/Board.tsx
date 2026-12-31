import { memo, useContext, useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { Chess, type Square } from 'chess.js';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import type { Side } from '../lib/content';
import { useStore } from '../lib/store';
import { Look } from '../lib/look';
import { pieceUrl, setUrl } from './pieces';
import { Icon } from './ui';

export type Move = { from: string; to: string; promotion?: string };
export type Arrow = { from: string; to: string; tone?: 'guide' | 'hint' };
/** One-shot effects. Change `id` to play the effect again. */
export type Fx = { kind: 'good' | 'bad' | 'trap' | 'mate'; sq: string; id: number };

const FILES = 'abcdefgh';
const SETTLE = { type: 'spring', stiffness: 430, damping: 36, mass: 0.9 } as const;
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

type PieceProps = {
  p: P; side: Side; grab: boolean; toppled: boolean; intro: boolean; drag: { dx: number; dy: number } | null; pace: number;
};
const PieceView = memo(function PieceView({ p, side, grab, toppled, intro, drag, pace }: PieceProps) {
  const still = useReducedMotion();
  const art = useContext(Look) ? setUrl : pieceUrl;
  const [x, y] = xy(p.sq, side);
  const ox = useMotionValue(0), oy = useMotionValue(0), lift = useMotionValue(0);
  const scale = useTransform(lift, [0, 1], [1, 1.17]);
  const shadow = useTransform(lift, [0, 1], ['drop-shadow(0 2px 1.5px rgb(20 10 0 / .4))', 'drop-shadow(0 13px 9px rgb(20 10 0 / .42))']);
  const tilt = useMotionValue(0);
  const [flying, setFlying] = useState(false);
  const last = useRef(p.sq), wasDragged = useRef(false), px = useRef(0);

  useEffect(() => {
    if (drag) {
      ox.set(drag.dx); oy.set(drag.dy);
      if (!wasDragged.current) animate(lift, 1, { type: 'spring', stiffness: 500, damping: 24 });
      // Lean into the direction of travel, then settle.
      const v = Math.max(-11, Math.min(11, (drag.dx - px.current) * 0.9));
      if (!still) { tilt.set(tilt.get() * 0.7 + v * 0.3); animate(tilt, 0, { duration: 0.35 }); }
      px.current = drag.dx;
      wasDragged.current = true;
    } else if (wasDragged.current) {
      wasDragged.current = false; px.current = 0;
      animate(ox, 0, SETTLE); animate(oy, 0, SETTLE);
      animate(lift, 0, { type: 'spring', stiffness: 380, damping: 26 });
      last.current = p.sq;
    }
  }, [drag, p.sq, ox, oy, lift, tilt, still]);

  useEffect(() => {
    if (last.current === p.sq) return;
    last.current = p.sq;
    if (still) return;
    setFlying(true);
    const hop = p.type[1] === 'N' ? 1 : 0.45;
    const a = animate(lift, [0, hop, 0], { duration: 0.36 * pace, ease: ['easeOut', 'easeIn'] });
    const t = setTimeout(() => setFlying(false), 420 * pace);
    return () => { a.stop(); lift.set(0); clearTimeout(t); setFlying(false); };
  }, [p.sq, p.type, lift, still, pace]);

  const spring = still ? { duration: 0 } : { type: 'spring' as const, stiffness: 300 / pace ** 2, damping: 29 / pace, mass: 0.85 };
  return (
    <motion.div
      className={`pc${grab ? ' grab' : ''}`}
      style={{ zIndex: drag ? 9 : flying ? 8 : 3 }}
      initial={intro && !still ? { x: `${x * 100}%`, y: `${y * 100 - 45}%`, opacity: 0 } : { x: `${x * 100}%`, y: `${y * 100}%`, opacity: 0, scale: 0.6 }}
      animate={{ x: `${x * 100}%`, y: `${y * 100}%`, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.35, rotate: 24, transition: { duration: 0.2 * pace, delay: 0.09 * pace } }}
      transition={{ ...spring, opacity: { duration: 0.18 }, ...(intro && !still ? { delay: 0.012 * (x + (y > 3 ? 7 - y : y) * 5) } : {}) }}
    >
      <motion.div className="pc-in" style={{ x: ox, y: oy, scale, rotate: tilt, filter: shadow }}>
        <motion.img
          src={art[p.type]} alt="" draggable={false}
          animate={toppled ? { rotate: 88, x: '14%', y: '16%' } : { rotate: 0, x: '0%', y: '0%' }}
          transition={toppled && !still ? { type: 'spring', stiffness: 110, damping: 9, delay: 0.32 } : { duration: 0.2 }}
        />
      </motion.div>
    </motion.div>
  );
});

function Shards({ at, dark }: { at: [number, number]; dark: boolean }) {
  const bits = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, d = 55 + Math.random() * 55;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: Math.random() * 260 - 130, s: 0.6 + Math.random() * 0.8 };
  }), []);
  return (
    <div className="cell fx" style={{ left: `${at[0] * 12.5}%`, top: `${at[1] * 12.5}%` }}>
      {bits.map((b, i) => (
        <motion.i key={i} className={`shard${dark ? ' dk' : ''}`}
          initial={{ x: 0, y: 0, scale: b.s, opacity: 0.95, rotate: 0 }}
          animate={{ x: `${b.x * 6}%`, y: `${b.y * 6}%`, scale: 0, opacity: 0, rotate: b.r }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.15, 0.8, 0.4, 1] }} />
      ))}
    </div>
  );
}

const TEETH = Array.from({ length: 7 }, (_, i) => {
  const a = Math.PI * (0.1 + (0.8 * i) / 6), w = 0.085;
  const pt = (r: number, t: number) => `${(50 - Math.cos(t) * r).toFixed(1)},${(50 - Math.sin(t) * r).toFixed(1)}`;
  return `${pt(37, a - w)} ${pt(24, a)} ${pt(37, a + w)}`;
});
const Jaw = () => (
  <g>
    <path d="M9 50 A41 41 0 0 1 91 50" fill="none" stroke="var(--steel-dk)" strokeWidth="9" strokeLinecap="round" />
    <path d="M9 50 A41 41 0 0 1 91 50" fill="none" stroke="var(--steel)" strokeWidth="5" strokeLinecap="round" />
    {TEETH.map((t) => <polygon key={t} points={t} fill="var(--steel)" stroke="var(--steel-dk)" strokeWidth="1.6" strokeLinejoin="round" />)}
  </g>
);
/** The signature moment: steel jaws snap shut around the square where the opponent went wrong. */
function Jaws({ at }: { at: [number, number] }) {
  const snap = { type: 'spring', stiffness: 900, damping: 21, mass: 0.7 } as const;
  return (
    <div className="cell fx jaws" style={{ left: `${at[0] * 12.5}%`, top: `${at[1] * 12.5}%` }}>
      <motion.svg viewBox="0 0 100 100" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.25, 1, 1, 1.05] }}
        transition={{ duration: 1.25, times: [0, 0.14, 0.76, 1] }}>
        <motion.g initial={{ y: -34 }} animate={{ y: 0 }} transition={{ ...snap, delay: 0.17 }}><Jaw /></motion.g>
        <motion.g initial={{ y: 34 }} animate={{ y: 0 }} transition={{ ...snap, delay: 0.17 }}><g transform="rotate(180 50 50)"><Jaw /></g></motion.g>
      </motion.svg>
      <motion.b className="ring bad" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 2.1, opacity: [0, 0.8, 0] }} transition={{ delay: 0.22, duration: 0.55 }} />
    </div>
  );
}

function Wave({ at }: { at: [number, number] }) {
  return (
    <div className="wave fx">
      {Array.from({ length: 64 }, (_, i) => {
        const d = Math.hypot((i % 8) - at[0], Math.floor(i / 8) - at[1]);
        return <motion.i key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 0.62, 0], scale: [0.6, 1, 1] }} transition={{ delay: 0.12 + d * 0.055, duration: 0.55 }} />;
      })}
    </div>
  );
}

function ArrowShape({ a, side }: { a: Arrow; side: Side }) {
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
  return (
    <motion.g className={`arrow ${a.tone ?? 'guide'}`} initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <motion.path d={d} fill="none" strokeWidth={0.17} strokeLinejoin="round" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.34, ease: [0.3, 0.7, 0.2, 1] }} />
      <motion.polygon points={head} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        transition={{ delay: 0.24, type: 'spring', stiffness: 520, damping: 20 }} />
    </motion.g>
  );
}

type Props = {
  fen: string; side?: Side; movable?: 'w' | 'b' | null; onMove?: (m: Move) => void; lastMove?: { from: string; to: string } | null;
  arrows?: Arrow[]; glow?: string | null; fx?: Fx | null; mated?: string | null; label?: string; pace?: number;
};
export default function Board({ fen, side = 'white', movable = null, onMove, lastMove, arrows = [], glow, fx, mated, label = 'Chess board', pace = 1 }: Props) {
  const look = useContext(Look), chosen = useStore((s) => s.settings.board);
  const theme = look ? 'stone' : chosen, art = look ? setUrl : pieceUrl;
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [known, setKnown] = useState(fen);
  const [pieces, setPieces] = useState<P[]>(() => reconcile([], fen));
  const [burst, setBurst] = useState<{ sq: string; dark: boolean; id: number } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ sq: string; x: number; y: number; dx: number; dy: number; live: boolean; again: boolean } | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [intro, setIntro] = useState(true);
  useEffect(() => { const t = setTimeout(() => setIntro(false), 900); return () => clearTimeout(t); }, []);

  if (known !== fen) {
    const next = reconcile(pieces, fen);
    const ids = new Set(next.map((p) => p.id));
    const lost = pieces.filter((p) => !ids.has(p.id));
    if (lost.length === 1 && next.length === pieces.length - 1) setBurst({ sq: lost[0].sq, dark: lost[0].type[0] === 'b', id: Date.now() });
    setKnown(fen); setPieces(next); setSel(null); setPromo(null); setDrag(null);
  }

  useEffect(() => {
    if (!fx || still || !box.current) return;
    if (fx.kind === 'bad') animate(box.current, { x: [0, -7, 6, -4, 2, 0] }, { duration: 0.34 });
    if (fx.kind === 'trap') animate(box.current, { x: [0, 0, -3, 3, -1, 0], y: [0, 0, 2, -2, 1, 0] }, { duration: 0.42 });
  }, [fx, still]);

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
      {fx?.kind === 'mate' && !still && <Wave key={fx.id} at={xy(fx.sq, side)} />}
      <AnimatePresence initial>
        {pieces.map((p) => (
          <PieceView key={p.id} p={p} side={side} pace={pace} intro={intro} grab={targets.has(p.sq)} toppled={mated === p.sq}
            drag={drag?.live && drag.sq === p.sq ? drag : null} />
        ))}
      </AnimatePresence>
      {burst && !still && <Shards key={burst.id} at={xy(burst.sq, side)} dark={burst.dark} />}
      <svg className="arrows" viewBox="0 0 8 8" aria-hidden>
        <AnimatePresence>{arrows.map((a) => <ArrowShape key={a.from + a.to + side} a={a} side={side} />)}</AnimatePresence>
      </svg>
      {fx && !still && fx.kind === 'trap' && <Jaws key={fx.id} at={xy(fx.sq, side)} />}
      {fx && !still && (fx.kind === 'good' || fx.kind === 'bad') && (
        <div key={fx.id} className="cell fx" style={{ left: `${xy(fx.sq, side)[0] * 12.5}%`, top: `${xy(fx.sq, side)[1] * 12.5}%` }}>
          <motion.b className={`ring ${fx.kind}`} initial={{ scale: 0.75, opacity: 0.9 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} />
          <motion.b className={`stamp ${fx.kind}`} initial={{ scale: 0, rotate: -40, opacity: 1 }} animate={{ scale: [0, 1.15, 1, 1, 0.6], rotate: 0, opacity: [1, 1, 1, 1, 0] }} transition={{ duration: 1, times: [0, 0.16, 0.26, 0.8, 1] }}><Icon n={fx.kind === 'good' ? 'check' : 'close'} /></motion.b>
        </div>
      )}
      <AnimatePresence>
        {promo && (
          <motion.div className="promo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) setPromo(null); }}>
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }}>
              {['q', 'n', 'r', 'b'].map((k) => (
                <button key={k} aria-label={`Promote to ${names[k.toUpperCase()]}`} onClick={() => { const m = promo; setPromo(null); onMove?.({ ...m, promotion: k }); }}>
                  <img src={art[movable + k.toUpperCase()]} alt="" />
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
  const look = useContext(Look), chosen = useStore((s) => s.settings.board);
  const theme = look ? 'stone' : chosen, art = look ? setUrl : pieceUrl;
  return (
    <div className={`mini ${theme}`} aria-hidden>
      {mark && <i className="mark" style={{ left: `${xy(mark, side)[0] * 12.5}%`, top: `${xy(mark, side)[1] * 12.5}%` }} />}
      {[...parseFen(fen)].map(([sq, t]) => {
        const [x, y] = xy(sq as Square, side);
        return <img key={sq} src={art[t]} alt="" loading="lazy" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} />;
      })}
    </div>
  );
});
