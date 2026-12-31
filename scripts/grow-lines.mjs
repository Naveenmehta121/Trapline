// Grows each course from real games: follows the replies opponents actually choose, picks our move with Stockfish,
// and proposes the most useful missing variations and traps. Output is a draft for a human to name and annotate.
// Usage: BOOK=book.tsv node scripts/grow-lines.mjs <outdir> [course ...]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { loadCourses } from './content-lib.mjs';
import { pool } from './engine-lib.mjs';

const [out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const WANT = 30, NODES = +(process.env.NODES ?? 170);
const R = (s, w = 1) => [s.split(' '), w];
const IT = 'e4 e5 Nf3 Nc6 Bc4';
const ROOTS = {
  'albin-countergambit': [R('d4 d5 c4 e5')], 'beat-the-caro-kann': [R('e4 c6')], 'beat-the-dutch': [R('d4 f5')], 'beat-the-french': [R('e4 e6')],
  'budapest-gambit': [R('d4 Nf6 c4 e5')], 'caro-kann': [R('e4 c6')], 'danish-gambit': [R('e4 e5 d4')], 'englund-gambit': [R('d4 e5')],
  'evans-gambit': [R(IT + ' Bc5 b4')], 'french-defence': [R('e4 e6')], 'fried-liver': [R(IT + ' Nf6 Ng5')], 'italian-black': [R(IT)],
  'italian-game': [R(IT), R('e4 e5 Nf3 d6 Bc4', 0.3), R('e4 e5 Nf3 f6', 0.05)], 'kings-gambit': [R('e4 e5 f4')], 'kings-indian': [R('d4 Nf6 c4 g6')],
  'jobava-london': [R('d4 d5 Nc3 Nf6 Bf4'), R('d4 d5 Nc3 e6 Bf4', 0.2), R('d4 d5 Nc3 c5', 0.12), R('d4 d5 Nc3 Nc6 Bf4', 0.1), R('d4 d5 Nc3 c6 Bf4', 0.08), R('d4 d5 Nc3 Bf5 Bf4', 0.1)],
  'london-system': [R('d4 d5 Bf4', 0.6), R('d4 Nf6 Bf4', 0.5)], 'queens-gambit-declined': [R('d4 d5 c4 e6')], 'queens-gambit': [R('d4 d5 c4')],
  'ruy-lopez-black': [R('e4 e5 Nf3 Nc6 Bb5')], 'ruy-lopez': [R('e4 e5 Nf3 Nc6 Bb5')], scandinavian: [R('e4 d5')], 'scotch-game': [R('e4 e5 Nf3 Nc6 d4')],
  'sicilian-defence': [R('e4 c5')], 'smith-morra': [R('e4 c5 d4 cxd4 c3')], 'stafford-gambit': [R('e4 e5 Nf3 Nf6')],
  'survival-kit': [R('e4 e5 Bc4', 0.4), R('e4 e5 Qh5', 0.3), R('e4 e5 Qf3', 0.12), R('e4 e5 d4', 0.25), R('e4 e5 Nc3', 0.25), R('e4 e5 f4', 0.25)], 'vienna-gambit': [R('e4 e5 Nc3')],
};
const JB = 'd4 d5 Nc3 Nf6 Bf4 ';
const FORCE = {
  'jobava-london': [['e6', 'e3'], ['Bf5', 'f3'], ['a6', 'e3'], ['Nc6', 'e3'], ['c6', 'e3'], ['c5', 'e3'], ['g6', 'Qd2']].map(([a, b]) => [JB + a, b]),
  'italian-game': [['e4 e5 Nf3 Nc6 Bc4 Nf6', 'd3']],
};

const key = (fen) => fen.split(' ').slice(0, 4).join(' ');
const book = new Map();
for (const row of readFileSync(process.env.BOOK, 'utf8').split('\n')) {
  const [epd, mv] = row.split('\t');
  if (mv) book.set(epd, mv);
}
const stats = (fen) => {
  const s = book.get(key(fen));
  if (!s) return { n: 0, m: new Map() };
  const m = new Map(); let n = 0;
  for (const x of s.split(',')) { const [u, w, d, l] = x.split(':'); const c = +w + +d + +l; m.set(u, { n: c, w: (+w + +d / 2) / c }); n += c; }
  return { n, m };
};
const cacheFile = join(out, 'engine.json');
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const save = () => writeFileSync(cacheFile, JSON.stringify(cache));
setInterval(save, 5000).unref();
const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const material = (g, me) => { let t = 0; for (const c of g.fen().split(' ')[0]) { const v = val[c.toLowerCase()]; if (v) t += (c < 'a') === (me === 'w') ? v : -v; } return t; };
const uci = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const cap = (v) => Math.max(-1500, Math.min(1500, v));

const { courses } = loadCourses(only);
await pool(courses, async (e, c) => {
  const me = c.side[0], sign = me === 'w' ? 1 : -1;
  /** Candidate moves for the side to move, scored from our side. */
  const an = async (g) => {
    const k = key(g.fen());
    if (!cache[k]) cache[k] = (await e.analyse(g.fen(), g.turn() === me ? { nodes: 130000, multipv: 3 } : { nodes: 50000 })).final.filter(Boolean).map((r) => [r.pv[0], r.cp]);
    return cache[k].map(([u, cp]) => ({ u, cp: cp * sign }));
  };
  /** A quick look, used to sweep many replies: [score, how it looks to a shallow eye]. */
  const glance = async (g, nodes = 5000) => {
    const k = key(g.fen()) + '~';
    if (!cache[k]) { const r = await e.analyse(g.fen(), { nodes }); cache[k] = [r.final[0]?.cp ?? 0, (r.byDepth[3] ?? r.final)[0]?.cp ?? 0]; }
    return cache[k].map((v) => cap(v * sign));
  };
  const mine = new Map(); // position -> our chosen moves
  const covered = new Set(), replies = new Set();
  const add = (sans) => { const g = new Chess(); for (const s of sans) { const k = key(g.fen()); const m = g.move(s); if (m.color === me) { if (!mine.has(k)) mine.set(k, new Map()); mine.get(k).set(m.lan, (mine.get(k).get(m.lan) ?? 0) + 1); } else replies.add(k + m.lan); covered.add(key(g.fen())); } };
  for (const l of c.lines) add(l.moves.map((m) => m.san));
  for (const [r] of ROOTS[c.slug]) { const g = new Chess(); for (const s of r) { const k = key(g.fen()); const m = g.move(s); if (m.color === me && !mine.has(k)) mine.set(k, new Map([[m.lan, 1]])); } }
  for (const [p, s] of FORCE[c.slug] ?? []) { const g = new Chess(); p.split(' ').forEach((x) => g.move(x)); const k = key(g.fen()); mine.set(k, new Map([[g.move(s).lan, 1]])); }

  const choose = async (g) => {
    const k = key(g.fen());
    if (mine.has(k)) return [...mine.get(k).keys()];
    const cand = await an(g), st = stats(g.fen()), top = cap(cand[0].cp);
    const slack = top >= 250 ? 40 : 28;
    const score = (r) => { const s = st.m.get(r.u), n = s?.n ?? 0; const w = n >= 60 ? (me === 'w' ? s.w : 1 - s.w) - 0.5 : 0; return cap(r.cp) - top + (cand[0].cp > 5000 ? 0 : 9 * Math.log10(n + 1) + 90 * w); };
    const ok = cand.filter((r) => top - cap(r.cp) <= slack && (cand[0].cp < 5000 || r.cp > 5000));
    return [ok.sort((a, b) => score(b) - score(a))[0].u];
  };
  const evalOf = async (g) => g.isCheckmate() ? (g.turn() === me ? -100000 : 100000) : g.isGameOver() ? 0 : (await an(g))[0].cp;
  const oppMoves = async (g, min = 0.03) => {
    const st = stats(g.fen());
    if (st.n >= 24) return [...st.m].filter(([, s]) => s.n >= 6 && s.n / st.n >= min).map(([u, s]) => ({ u, p: s.n / st.n, n: s.n })).sort((a, b) => b.n - a.n);
    return [{ u: (await an(g))[0].u, p: 1, n: 0, engine: true }];
  };

  // Best-first walk over the positions we are most likely to meet.
  const q = ROOTS[c.slug].map(([r, w]) => ({ path: r, w }));
  const seen = new Set(), branches = [];
  let spent = 0;
  while (q.length && spent < NODES) {
    q.sort((a, b) => b.w - a.w);
    const { path, w } = q.shift();
    const g = new Chess(); path.forEach((s) => g.move(s));
    if (path.length > 24 || g.isGameOver()) continue;
    const k = key(g.fen());
    if (seen.has(k)) continue;
    seen.add(k);
    if (g.turn() === me) {
      const ch = await choose(g); spent++;
      for (const u of ch) { const h = new Chess(g.fen()); q.push({ path: [...path, uci(h, u).san], w: w * ch.length ** -0.6 }); }
    } else {
      if (stats(g.fen()).n < 24) continue; // past the real games: nothing here is a variation people play
      spent++;
      for (const r of await oppMoves(g, 0.03)) {
        const h = new Chess(g.fen()), san = uci(h, r.u).san, p2 = [...path, san], w2 = w * r.p;
        if (!replies.has(k + r.u) || !covered.has(key(h.fen()))) branches.push({ path: p2, w: w2, p: r.p, at: k });
        q.push({ path: p2, w: w2 });
      }
    }
  }
  /** Natural-looking replies that lose: greedy captures, routine development, castling, pawn kicks. */
  const mistakes = async (lines) => {
    const found = [], done = new Set();
    for (const [li, sans] of lines.entries()) {
      const g = new Chess(); let shared = 0;
      for (const [i, s] of sans.entries()) {
        if (g.turn() !== me && i >= 4 && i <= 21 && !done.has(key(g.fen()))) {
          const k = key(g.fen()); done.add(k);
          const st = stats(g.fen()), [before] = await glance(g, 30000);
          if (before < 170) for (const m of g.moves({ verbose: true })) {
            const p = (st.m.get(m.lan)?.n ?? 0) / Math.max(st.n, 60), back = me === 'w' ? '78' : '12';
            const natural = m.captured || m.san.startsWith('O-O') || m.san.includes('+') || ('nb'.includes(m.piece) && !back.includes(m.to[1])) || (m.piece === 'q' && 'cdefg'.includes(m.to[0])) || (m.piece === 'p' && 'cdef'.includes(m.to[0]));
            if ((!natural && p < 0.04) || m.san === s || replies.has(k + m.lan)) continue;
            const h = new Chess(m.after); if (h.isGameOver()) continue;
            const [quick, shallow] = await glance(h);
            if (quick - before < 90 || quick < 130) continue;
            const r = await an(h), after = r[0].cp, swing = cap(after) - before;
            if (swing < 130 || after < 170 || (r[1] && cap(after) - cap(r[1].cp) < 60 && cap(after) < 600)) continue;
            const reply = uci(new Chess(m.after), r[0].u);
            if (reply.to === m.to && val[m.piece] > (val[m.captured] ?? 0) + 1) continue; // simply hangs the piece that moved
            const hidden = Math.max(0, Math.min(500, cap(after) - shallow));
            found.push({ path: [...sans.slice(0, i), m.san], at: k, line: li, trap: true, p, w: p, swing, after, hidden,
              score: (0.3 + hidden / 150) * Math.sqrt(Math.min(swing, 600)) * 0.95 ** i * (1 + 14 * p) * (m.captured ? 1.25 : 1) });
          }
        }
        g.move(s); shared++;
      }
    }
    return found;
  };
  // First the variations people play, then the best traps hidden inside them.
  const picked = [], per = new Map(), have = new Set(covered);
  const need = WANT - c.lines.length;
  const TRAPS = Math.max(0, Math.min(need, Math.round(WANT * 0.55) - c.lines.filter((l) => l.kind === 'trap').length));
  const lineUse = new Map(), family = new Map(); let pit = null;
  const kin = (b) => [6, 8, 10].map((n) => b.path.slice(0, n).join(' '));
  const rate = (b) => (b.trap ? b.score * 0.45 ** (lineUse.get(b.line) ?? 0) : b.w ** 0.5 * (b.path.length > 17 ? 0.6 : 1)) * kin(b).reduce((t, x) => t * 0.88 ** (family.get(x) ?? 0), 1) * (b.trap ? 0.4 : 0.72) ** (per.get(b.at) ?? 0);
  for (;;) {
    if (picked.length >= need) break;
    if (!pit && picked.length >= need - TRAPS || !pit && !branches.length) {
      pit = await mistakes([...c.lines.map((l) => l.moves.map((m) => m.san)), ...picked.map((l) => l.path)]);
      console.log(c.slug, 'positions', spent, 'variations left', branches.length, 'mistakes', pit.length);
    }
    const from = pit?.length ? pit : branches;
    if (!from.length) break;
    from.sort((a, b) => rate(b) - rate(a));
    const b = from.shift();
    const g = new Chess(); b.path.forEach((s) => g.move(s));
    if (have.has(key(g.fen()))) continue;
    // Play it out: our best practical move against the most common reply.
    const path = [...b.path]; let slip = b.trap ? path.length - 1 : -1, ev = b.after ?? 0, good = true;
    const base = [];
    for (;;) {
      if (g.isGameOver()) break;
      if (g.turn() === me) {
        const ch = await choose(g);
        const u = ch.find((x) => { const h = new Chess(g.fen()); uci(h, x); return !have.has(key(h.fen())); }) ?? ch[0];
        path.push(uci(g, u).san);
        if (g.isGameOver()) break;
        ev = await evalOf(g);
        const best = (await an(g))[0].u;
        const h = new Chess(g.fen()); const mv = uci(h, best);
        const quiet = !mv.captured && !mv.san.includes('+');
        const n = path.length;
        if (slip >= 0) { const since = n - slip; if ((since >= 5 && material(h, me) >= 2 && quiet && ev > 180) || since >= 15 || n >= 36) break; }
        else if ((n >= 25 && quiet) || n >= 31) break;
      } else {
        const before = await evalOf(g), list = await oppMoves(g, 0.01);
        let r = list[0];
        // Once ahead, prefer a natural reply that does not simply collapse at once.
        const u = r.u; const h = new Chess(g.fen()); uci(h, u);
        const after = await evalOf(h);
        if (slip < 0 && cap(after) - cap(before) >= 110 && after >= 150) slip = path.length;
        else if (slip >= 0 && cap(after) - cap(before) > 300 && after < 90000 && r.p < 0.5) { r = { u: (await an(g))[0].u }; }
        base.push(path.length);
        path.push(uci(g, r.u).san);
      }
      if (have.has(key(g.fen())) && path.length > b.path.length + 1) { /* transposed into a line we already teach */ if (path.length - b.path.length < 8) good = false; }
      if (!good || path.length > 40) break;
    }
    if (!good) continue;
    if (ev < (slip >= 0 ? 130 : -110)) continue;
    for (const x of kin(b)) family.set(x, (family.get(x) ?? 0) + 1);
    if (b.trap) lineUse.set(b.line, (lineUse.get(b.line) ?? 0) + 1);
    per.set(b.at, (per.get(b.at) ?? 0) + 1);
    const h = new Chess(); path.forEach((s, i) => { h.move(s); if (i >= b.path.length - 1) have.add(key(h.fen())); });
    picked.push({ path, at: b.path.length - 1, slip, ev, p: b.p, w: b.w, swing: b.swing, hidden: b.hidden });
  }
  picked.sort((a, b) => (a.path.join(' ') < b.path.join(' ') ? -1 : 1));
  const text = picked.map((l, i) => {
    const mv = l.path.map((s, k) => `${k % 2 ? '' : `${k / 2 + 1}.`}${k === l.at ? '«' : ''}${s}${k === l.slip ? '?' : ''}${k === l.at ? '»' : ''}`).join(' ');
    return `${i + 1} ${l.slip >= 0 ? 'TRAP' : 'theory'} reply ${(l.p * 100).toFixed(0)}% end ${Math.abs(l.ev) > 90000 ? 'mate' : (l.ev / 100).toFixed(1)} | ${mv}`;
  }).join('\n');
  writeFileSync(join(out, c.slug + '.txt'), text + '\n');
  writeFileSync(join(out, c.slug + '.json'), JSON.stringify(picked));
  console.log(c.slug, 'had', c.lines.length, 'new', picked.length, 'traps', picked.filter((p) => p.slip >= 0).length);
  save();
});
