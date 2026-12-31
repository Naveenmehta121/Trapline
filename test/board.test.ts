import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseFen, reconcile } from '../src/components/Board';

type P = Parameters<typeof reconcile>[0];
const start = (fen: string): P => reconcile([], fen);
const at = (ps: P, sq: string) => ps.find((p) => p.sq === sq);
const step = (fen: string, san: string) => { const g = new Chess(fen), a = start(fen); g.move(san); return [a, reconcile(a, g.fen()), g.fen()] as const; };

describe('piece animation keeps the identity of each piece', () => {
  it.each([
    ['capture', 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5', [['e4', 'd5']]],
    ['castling', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O-O', [['e1', 'c1'], ['a1', 'd1'], ['h1', 'h1']]],
    ['en passant', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6', [['e5', 'd6']]],
    ['underpromotion', '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a8=N', [['a7', 'a8']]],
  ] as const)('%s', (_, fen, san, pairs) => {
    const [a, b, after] = step(fen, san);
    for (const [from, to] of pairs) expect(at(b, to)!.id).toBe(at(a, from)!.id);
    expect(new Map(b.map((p) => [p.sq, p.type]))).toEqual(parseFen(after));
    expect(new Set(b.map((p) => p.id)).size).toBe(b.length);
  });
});
