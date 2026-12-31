// Checks every authored line with Stockfish and caches scores in content/evals.json.
// Usage: npm run check:engine -- [course-slug ...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { ROOT, loadCourses } from './content-lib.mjs';
import { pool } from './engine-lib.mjs';

const DEPTH = 16;
const FILE = join(ROOT, 'content/evals.json');
const cache = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
const { courses, errors } = loadCourses(process.argv.slice(2));
errors.forEach((e) => console.log('ERROR', e));

const START = new Chess().fen();
const fens = new Set([START]);
for (const c of courses) for (const l of c.lines) for (const m of l.moves) fens.add(m.fen);
const todo = [...fens].filter((f) => !cache[f]);
const save = () => writeFileSync(FILE, JSON.stringify(cache, null, 0).replaceAll('},"', '},\n"') + '\n');
const timer = setInterval(save, 10_000); // an interrupted run keeps what it has
await pool(todo, async (e, fen) => {
  const g = new Chess(fen);
  if (g.isCheckmate()) { cache[fen] = { cp: g.turn() === 'w' ? -100000 : 100000, best: '' }; return; }
  if (g.isDraw()) { cache[fen] = { cp: 0, best: '' }; return; }
  const [r] = (await e.analyse(fen, { depth: DEPTH })).final;
  const pv = [];
  for (const u of r.pv.slice(0, 8)) {
    try { pv.push(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; }
  }
  cache[fen] = { cp: r.cp, best: pv.join(' ') };
});
clearInterval(timer);
save();

const show = (cp) => Math.abs(cp) > 90000 ? `${cp < 0 ? '-' : ''}M${100000 - Math.abs(cp)}` : (cp / 100).toFixed(1);
const clamp = (v) => Math.max(-1000, Math.min(1000, v));
let problems = 0;
for (const c of courses) {
  const s = c.side === 'white' ? 1 : -1;
  console.log(`\n# ${c.slug}`);
  for (const l of c.lines) {
    const warn = [];
    let prev = START;
    l.moves.forEach((m, i) => {
      const mine = (i % 2 === 0) === (s === 1);
      const a = clamp(cache[prev].cp * s), b = clamp(cache[m.fen].cp * s);
      if (mine && a - b > 70) warn.push(`   ${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}${m.san} drops ${show(a)} -> ${show(b)}; engine: ${cache[prev].best}`);
      prev = m.fen;
    });
    const end = cache[prev].cp * s;
    if (!l.moves.length) continue;
    if ((l.kind === 'trap' && end < 100) || (l.kind === 'theory' && end < -70)) warn.push(`   ends at ${show(end)}; best now: ${cache[prev].best}`);
    problems += warn.length;
    console.log(`${warn.length ? 'x' : 'ok'} ${l.id} (${l.kind}) ${l.moves.length} plies, end ${show(end)}`);
    warn.forEach((w) => console.log(w));
  }
}
console.log(`\n${problems} notes, ${todo.length} new positions`);
