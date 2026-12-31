import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { PATTERNS, allLines, courses, isMine, lineByKey, lineKey, trail, traps } from '../src/lib/content';

describe('courses', () => {
  it('has a unique key for every line', () => expect(lineByKey.size).toBe(allLines.length));
  it.each(allLines.map((l) => [lineKey(l), l] as const))('%s is legal and teachable', (_, l) => {
    const g = new Chess();
    for (const m of l.moves) { g.move(m.san); expect(g.fen()).toBe(m.after); }
    const side = courses.find((c) => c.slug === l.course)!.side;
    expect(l.moves.some((m, i) => isMine(side, i) && m.note)).toBe(true);
    expect(l.goal && l.takeaway).toBeTruthy();
  });
  it('marks a mistake by the opponent, with a reply to it, in every trap', () => {
    for (const t of traps) {
      const side = courses.find((c) => c.slug === t.course)!.side;
      expect(PATTERNS[t.pattern!], lineKey(t)).toBeDefined();
      expect(isMine(side, t.mistake!), lineKey(t)).toBe(false);
      expect(t.moves.length, lineKey(t)).toBeGreaterThan(t.mistake! + 1);
    }
  });
  it('has a full set of lines and traps in every course', () => {
    for (const c of courses) {
      expect(c.lines.length, c.slug).toBeGreaterThanOrEqual(25);
      expect(c.lines.filter((l) => l.kind === 'trap').length, c.slug).toBeGreaterThanOrEqual(8);
    }
  });
  it('draws each course as one connected trail', () => {
    for (const c of courses) {
      const rows = trail(c);
      expect(rows).toHaveLength(c.lines.length);
      rows.forEach((r, i) => expect(r.parent).toBeLessThan(i));
    }
  });
});

describe('puzzles', () => {
  type P = { id: string; o: string; fen: string; m: string[]; mate: number };
  const puzzles: P[] = JSON.parse(readFileSync('public/data/puzzles.json', 'utf8'));
  it('are legal, end on the solver’s move, and mate when they say so', () => {
    expect(new Set(puzzles.map((p) => p.id)).size).toBe(puzzles.length);
    for (const p of puzzles) {
      const side = courses.find((c) => c.slug === p.o)!.side;
      const g = new Chess(p.fen);
      expect(g.turn(), p.id).not.toBe(side[0]);
      for (const u of p.m) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      expect(p.m.length % 2, p.id).toBe(0);
      expect(g.isCheckmate(), p.id).toBe(p.mate > 0);
    }
  });
});
