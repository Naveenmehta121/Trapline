// Builds public/data/puzzles.json from the course positions.
// For each position it looks for replies that seem fine at a glance (shallow search) but lose to a tactic
// (deep search), then keeps the ones where the punishment is the only good move.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { ROOT, loadCourses } from './content-lib.mjs';
import { pool } from './engine-lib.mjs';

const clamp = (v) => Math.max(-1200, Math.min(1200, v));
const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const move = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const key = (fen) => fen.split(' ').slice(0, 4).join(' ');

const { courses } = loadCourses(process.argv.slice(2));
const jobs = new Map(); // position with the opponent to move
for (const c of courses) {
  const me = c.side[0];
  for (const l of c.lines) {
    const g = new Chess();
    l.moves.forEach((m, i) => {
      if (g.turn() !== me && i >= 3) {
        const j = jobs.get(key(g.fen())) ?? { fen: g.fen(), slug: c.slug, line: l.id, me, book: new Set() };
        j.book.add(m.uci);
        jobs.set(key(g.fen()), j);
      }
      g.move(m.san);
    });
  }
}

/** Follow the tactic while our move is clearly the only good one. */
async function solve(e, fen, sign) {
  const g = new Chess(fen), sol = [];
  let foundAt = 1, mate = false;
  for (let n = 0; n < 5; n++) {
    const { byDepth, final } = await e.analyse(g.fen(), { depth: 14, multipv: 2 });
    const [a, b] = final;
    if (!a) break;
    const top = clamp(a.cp * sign), second = b ? clamp(b.cp * sign) : -1200;
    if (b && (top < 180 || top - second < 170)) break;
    if (n > 0 && !b) { /* forced recapture or only move adds nothing */ if (!g.isCheck() && sol.length) break; }
    if (n === 0) for (const [d, r] of Object.entries(byDepth)) if (r[0]?.pv[0] !== a.pv[0]) foundAt = +d + 1;
    sol.push(a.pv[0]);
    move(g, a.pv[0]);
    if (g.isCheckmate()) { mate = true; break; }
    if (g.isGameOver()) break;
    const reply = (await e.analyse(g.fen(), { depth: 12 })).final[0].pv[0];
    sol.push(reply);
    move(g, reply);
    if (g.isGameOver()) break;
  }
  if (sol.length % 2 === 0) sol.pop();
  return { sol, foundAt, mate };
}

// Step one sensible move off the book, answer it well, and look there too.
const extra = await pool([...jobs.values()], async (e, j) => {
  const out = [];
  for (const r of (await e.analyse(j.fen, { depth: 9, multipv: 3 })).final.filter(Boolean)) {
    if (j.book.has(r.pv[0]) || !r.pv[1]) continue;
    const g = new Chess(j.fen);
    move(g, r.pv[0]); move(g, r.pv[1]);
    if (!g.isGameOver()) out.push({ fen: g.fen(), slug: j.slug, line: j.line, me: j.me, book: new Set() });
  }
  return out;
});
for (const j of extra.flat()) if (!jobs.has(key(j.fen))) jobs.set(key(j.fen), j);

const found = await pool([...jobs.values()], async (e, j) => {
  const out = [], sign = j.me === 'w' ? 1 : -1;
  const shallow = (await e.analyse(j.fen, { depth: 4, multipv: 40 })).final.filter(Boolean);
  if (!shallow.length) return out;
  const bestShallow = clamp(shallow[0].cp * -sign);
  const base = clamp((await e.analyse(j.fen, { depth: 13 })).final[0].cp * sign);
  if (base > 900) return out;
  const matesOnly = base > 250; // already winning: only a forced mate is instructive
  const tempting = shallow.filter((r) => bestShallow - clamp(r.cp * -sign) < 170).slice(0, 12).map((r) => r.pv[0]);
  for (const u of new Set([...j.book, ...tempting])) {
    const g = new Chess(j.fen);
    const mv = move(g, u);
    if (g.isGameOver()) continue;
    const deep = clamp((await e.analyse(g.fen(), { depth: 13 })).final[0].cp * sign);
    if (deep - base < 170 || deep < 180 || (matesOnly && deep < 1200)) continue;
    const { sol, foundAt, mate } = await solve(e, g.fen(), sign);
    if (!sol.length || (matesOnly && !mate)) continue;
    const h = new Chess(g.fen()), first = move(h, sol[0]);
    const plainRecapture = first.captured && first.to === mv.to && val[first.captured] >= val[first.piece] - 1;
    const plainCapture = sol.length === 1 && first.captured && val[first.captured] > val[first.piece];
    if (!mate && (plainRecapture || plainCapture)) continue;
    const inBook = j.book.has(u);
    const mine = (sol.length + 1) / 2;
    const level = mine >= 3 || foundAt >= 9 ? 3 : mine === 2 || foundAt >= 6 ? 2 : 1;
    out.push({ o: j.slug, fen: j.fen, m: [u, ...sol], lv: level, mate: mate ? (sol.length + 1) / 2 : 0, gain: Math.round(deep), book: inBook ? 1 : 0 });
  }
  return out.sort((a, b) => b.book - a.book || b.m.length - a.m.length).slice(0, 3);
});

const seen = new Set(), puzzles = [];
for (const p of found.flat()) {
  const k = key(p.fen) + p.m[0];
  if (seen.has(k)) continue;
  seen.add(k);
  puzzles.push({ id: createHash('sha1').update(k).digest('hex').slice(0, 8), ...p }); // stable, so solved puzzles stay solved
}
mkdirSync(join(ROOT, 'public/data'), { recursive: true });
writeFileSync(join(ROOT, 'public/data/puzzles.json'), JSON.stringify(puzzles).replaceAll('},{', '},\n{'));
const by = (f) => puzzles.reduce((a, p) => ((a[f(p)] = (a[f(p)] ?? 0) + 1), a), {});
console.log(jobs.size, 'positions ->', puzzles.length, 'puzzles', { level: by((p) => p.lv), mates: puzzles.filter((p) => p.mate).length, length: by((p) => p.m.length / 2), book: by((p) => p.book) });
