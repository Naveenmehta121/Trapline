import { Chess } from 'chess.js';
import raw from '../data/courses.json';

export type Side = 'white' | 'black';
export type LineMove = { san: string; note?: string; pct?: number; uci: string; before: string; after: string };
export type Line = {
  id: string; course: string; side: Side; kind: 'theory' | 'trap'; name: string; pattern: string | null;
  goal: string; takeaway: string; eval: number | string; mistake?: number; chapter: string; adv: number[]; sans: string[]; moves: LineMove[];
};
export type Course = {
  slug: string; title: string; side: Side; eco: string; level: string; soundness: string; summary: string;
  ideas: string[]; chapters: string[]; lines: Line[];
};

export const START = new Chess().fen();

/** Plays out SAN moves once and caches positions on first use. */
export function expand(sans: string[], notes: (string | undefined)[] = [], pct: (number | undefined)[] = []): LineMove[] {
  const g = new Chess();
  return sans.map((s, i) => {
    const m = g.move(s);
    return { san: m.san, note: notes[i] || undefined, pct: pct[i], uci: m.lan, before: m.before, after: m.after };
  });
}

type RawLine = Omit<Line, 'moves' | 'sans' | 'course' | 'side'> & { moves: [string, string?, number?][] };
export const courses: Course[] = (raw as unknown as (Omit<Course, 'lines'> & { lines: RawLine[] })[]).map((c) => ({
  ...c,
  lines: c.lines.map((l) => {
    let cache: LineMove[] | undefined;
    const sans = l.moves.map((m) => m[0]);
    return {
      ...l, course: c.slug, side: c.side, sans,
      get moves() { return (cache ??= expand(sans, l.moves.map((m) => m[1]), l.moves.map((m) => m[2]))); },
    };
  }),
}));

const ORDER = ['italian-game', 'fried-liver', 'vienna-gambit', 'london-system', 'jobava-london', 'queens-gambit', 'scotch-game', 'smith-morra', 'danish-gambit', 'kings-gambit', 'evans-gambit', 'ruy-lopez', 'beat-the-caro-kann', 'beat-the-french', 'beat-the-dutch', 'survival-kit', 'caro-kann', 'italian-black', 'scandinavian', 'queens-gambit-declined', 'stafford-gambit', 'englund-gambit', 'budapest-gambit', 'albin-countergambit', 'sicilian-defence', 'french-defence', 'kings-indian', 'ruy-lopez-black'];
courses.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));

export const courseBySlug = new Map(courses.map((c) => [c.slug, c]));
export const allLines = courses.flatMap((c) => c.lines);
export const lineKey = (l: Pick<Line, 'course' | 'id'>) => `${l.course}/${l.id}`;
export const lineByKey = new Map(allLines.map((l) => [lineKey(l), l]));
export const traps = allLines.filter((l) => l.kind === 'trap');

/** Ply index parity: is this half-move played by the learner? */
export const isMine = (side: Side, ply: number) => (ply % 2 === 0) === (side === 'white');
export const posKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
export const moveNo = (ply: number) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'}`;

export function evalText(l: Line): string {
  const s = l.side === 'white' ? 1 : -1;
  if (typeof l.eval === 'string') return 'Checkmate or forced mate';
  const v = l.eval * s;
  const side = l.side === 'white' ? 'White' : 'Black';
  if (v >= 2.5) return `Winning for ${side}`;
  if (v >= 0.8) return `${side} is clearly better`;
  if (v > -0.35) return v >= 0.35 ? `${side} is a little better` : 'About equal';
  if (v > -0.8) return `Slightly worse for ${side}, but playable`;
  return `Objectively worse for ${side}. A practical try`;
}

export const PATTERNS: Record<string, { name: string; look: string }> = {
  'king-hunt': { name: 'King hunt', look: 'A sacrifice drags the king out, then every move is a check until something falls.' },
  'f7-strike': { name: 'Strike on f7', look: 'f7 and f2 are guarded only by the king. Bishop, queen and knight all aim there.' },
  'mating-net': { name: 'Mating net', look: 'Your pieces already cover the escape squares. One quiet move closes the net.' },
  fork: { name: 'Fork', look: 'One piece hits two targets. Look for a loose piece on the same line as the king.' },
  'piece-trap': { name: 'Trapped piece', look: 'A bishop or knight has run out of squares. Pawns do the catching.' },
  'pin-break': { name: 'False pins', look: 'A pinned piece moves anyway, or a pawn turns out to be pinned.' },
  'queen-trap': { name: 'Queen trap', look: 'The queen went shopping. Take away her way home, one tempo at a time.' },
  'discovered-attack': { name: 'Discovered attack', look: 'One piece moves with a threat and uncovers another behind it.' },
  'smothered-mate': { name: 'Smothered mate', look: 'A knight gives mate because the king is boxed in by its own army.' },
  'long-diagonal': { name: 'Long diagonal', look: 'A bishop or queen wakes up on an open diagonal and hits the corner.' },
  'legal-mate': { name: 'Legal’s mate', look: 'You ignore the pin on your queen, because three minor pieces give mate.' },
  promotion: { name: 'Early promotion', look: 'A pawn runs through on f2 and becomes a new piece before move ten.' },
  pin: { name: 'Killer pin', look: 'A piece cannot move because something bigger stands behind it. Attack it again.' },
  'poisoned-pawn': { name: 'Poisoned pawn', look: 'A free pawn costs time or opens a line. The bill arrives a move later.' },
  'loose-piece': { name: 'Loose piece', look: 'An unprotected piece is a target. A check or a threat wins it.' },
  'pawn-kick': { name: 'Pawn kick', look: 'Pawns push the pieces back with tempo until one has nowhere to go.' },
  deflection: { name: 'Deflection', look: 'Give something to pull the king away from the piece it protects.' },
};

/** Lines sorted so that shared openings sit next to each other, plus how each one branches off. */
export type TrailRow = { line: Line; parent: number; at: number };
export function trail(course: Course): TrailRow[] {
  const rows: TrailRow[] = [];
  const walk = (lines: Line[], depth: number, parent: number, at: number) => {
    let cur = lines;
    let d = depth;
    for (;;) {
      const groups = new Map<string, Line[]>();
      for (const l of cur) {
        const k = l.sans[d] ?? '';
        groups.set(k, [...(groups.get(k) ?? []), l]);
      }
      if (groups.size === 1 && !groups.has('')) { d++; continue; }
      if (cur.length === 1) { rows.push({ line: cur[0], parent, at }); return; }
      const [first, ...rest] = [...groups.values()];
      const row = rows.length;
      if (first.length === 1 || groups.has('')) rows.push({ line: first[0], parent, at });
      else walk(first, d, parent, at);
      for (const g of rest) walk(g, d, row, d);
      return;
    }
  };
  walk(course.lines, 0, -1, 0);
  return rows;
}

/** Lines grouped into named variations, in the order the opening branches. */
export function chapters(course: Course): { name: string; lines: Line[] }[] {
  const at = (n: string) => (course.chapters.indexOf(n) + 99) % 99 || (course.chapters[0] === n ? 0 : 99);
  const out = new Map<string, Line[]>();
  for (const { line } of trail(course)) out.set(line.chapter, [...(out.get(line.chapter) ?? []), line]);
  return [...out].map(([name, lines]) => ({ name, lines })).sort((a, b) => at(a.name) - at(b.name));
}
export const ordered = (course: Course) => chapters(course).flatMap((c) => c.lines);
export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
