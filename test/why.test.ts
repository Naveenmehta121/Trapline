import { describe, expect, it } from 'vitest';
import { tell } from '../src/lib/why';

const s = (cp: number, pv: string, mate: number | null = null) => ({ cp, mate, pv: pv.split(' ').filter(Boolean) });
describe('the reason a move is wrong', () => {
  it.each([
    ['a lost queen', 'r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R b KQkq - 2 5', 'd8h4', s(900, 'f3h4 c5d4'), 'White plays Nxh4 and wins your queen.', 2],
    ['a piece for a pawn', 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'f3e5', s(300, 'd6e5 d2d3'), 'Black plays dxe5 and wins your knight for a pawn.', 2],
    ['mate at once', 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'g2g4', s(10000, 'd8h4', 1), 'Black plays Qh4#. That is checkmate.', 2],
    ['stalemate', '7k/8/6K1/8/8/8/5Q2/8 w - - 0 1', 'f2f7', s(0, ''), 'Qf7 is stalemate, so the game ends in a draw.', 1],
    ['a missed chance', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'a2a3', s(10, 'g8f6 b1c3'), 'Black answers Nf6 and gets away. Your chance is gone.', 2],
  ])('names %s', (_, fen, uci, after, text, arrows) => {
    const w = tell(fen, uci, after, s(-400, 'a7a6'));
    expect(w.text).toBe(text);
    expect(w.arrows).toHaveLength(arrows);
  });
});
