import { Chess } from 'chess.js';
import type { Arrow } from '../components/Board';
import { Engine, type Study } from './engine';

/** What is wrong with a move: arrows to draw on the board, and one or two sentences. */
export type Why = { arrows: Arrow[]; text: string };
const NAME: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const WORTH: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const balance = (g: Chess, side: string) => g.board().flat().reduce((n, p) => n + (p ? (p.color === side ? 1 : -1) * WORTH[p.type] : 0), 0);
const part = (u: string) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
export const ownArrow = (uci: string): Arrow => ({ ...part(uci), tone: 'bad' });

/** Puts the engine's answer into words. `after` studies the position after the wrong move, `best` the one after the right move. */
export function tell(before: string, uci: string, after: Study, best: Study | null): Why {
  const g = new Chess(before), me = g.turn(), you = me === 'w' ? 'b' : 'w', them = me === 'w' ? 'Black' : 'White';
  const start = balance(g, you), mine = g.move(part(uci));
  const arrows = [ownArrow(uci)];
  if (g.isStalemate()) return { arrows, text: `${mine.san} is stalemate, so the game ends in a draw.` };
  if (g.isDraw() || !after.pv.length) return { arrows, text: `${mine.san} lets the game end in a draw.` };
  const line: { from: string; to: string; san: string; captured?: string; level: number }[] = [];
  for (const u of after.pv.slice(0, 7)) { try { const { from, to, san, captured } = g.move(part(u)); line.push({ from, to, san, captured, level: balance(g, you) }); } catch { break; } }
  const reply = line[0], then = line[2];
  const threat = (m: { from: string; to: string }, n: number): Arrow => ({ from: m.from, to: m.to, tone: 'threat', n });
  arrows.push(threat(reply, 1));
  const second = () => { if (then) arrows.push(threat(then, 2)); };
  if (after.mate && after.mate > 0) {
    if (after.mate > 1) second();
    return { arrows, text: after.mate === 1 ? `${them} plays ${reply.san}. That is checkmate.` : `${them} plays ${reply.san} and forces mate in ${after.mate}.` };
  }
  // Count material only where the captures have stopped.
  const quiet = line.filter((_, i) => i % 2 === 1 && !line[i + 1]?.captured).at(0) ?? line.at(-1)!;
  const won = quiet.level - start, cp = -after.cp;
  if (cp < 80 && won >= 1) {
    const what = (m: (typeof line)[number]) => {
      const lost = WORTH[m.captured!], got = mine.captured ? WORTH[mine.captured] : 0;
      if (m.captured === 'p') return won === 1 ? 'wins a pawn' : 'comes out ahead in material';
      if (Math.abs(lost - won) <= (won > 2 ? 1 : 0)) return `wins your ${NAME[m.captured!]}`;
      if (got && lost - got === won) return `wins your ${NAME[m.captured!]} for a ${NAME[mine.captured!]}`;
      return `takes your ${NAME[m.captured!]} and comes out ahead in material`;
    };
    if (reply.captured) return { arrows, text: `${them} plays ${reply.san} and ${what(reply)}.` };
    if (then?.captured && line.indexOf(quiet) >= 2) { second(); return { arrows, text: `${them} plays ${reply.san}. Next comes ${then.san}, which ${what(then)}.` }; }
  }
  const top = best ? -best.cp : null;
  if (cp <= -100) { second(); return { arrows, text: `${them} answers ${reply.san} and has the better game.` }; }
  if (best?.mate && best.mate <= 0 && cp >= 100) return { arrows, text: `You are still better after ${reply.san}, but you had a forced mate.` };
  if (top !== null && top - cp >= 150) return { arrows, text: cp >= 100 ? `You are still better after ${reply.san}, but there is something much stronger.` : `${them} answers ${reply.san} and gets away. Your chance is gone.` };
  if (top !== null && top - cp >= 40) return { arrows, text: `${them} answers ${reply.san}, and you have less than the right move gives you.` };
  return { arrows, text: `${mine.san} can be played, and ${them} answers ${reply.san}. It is just not the move of this line.` };
}

let engine: Engine | null = null;
/** Asks Stockfish why a move is wrong. If the engine cannot load, only the wrong move is marked. */
export async function whyWrong(before: string, uci: string, right: string): Promise<Why> {
  const after = (u: string) => { const g = new Chess(before); g.move(part(u)); return g.fen(); };
  try {
    engine ??= new Engine();
    const a = await engine.study(after(uci));
    return tell(before, uci, a, await engine.study(after(right), 350));
  } catch {
    engine?.quit(); engine = null;
    return { arrows: [ownArrow(uci)], text: 'That is not the move here.' };
  }
}
