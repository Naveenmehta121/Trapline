// Turns content/ into the JSON the app loads. Fails the build on any illegal move.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { ROOT, loadCourses } from './content-lib.mjs';

const { courses, errors } = loadCourses();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const evalFile = join(ROOT, 'content/evals.json');
const evals = existsSync(evalFile) ? JSON.parse(readFileSync(evalFile, 'utf8')) : {};
const clamp = (v) => Math.max(-1000, Math.min(1000, v));
const START = new Chess().fen();

const popFile = join(ROOT, 'content/popularity.json');
const pop = existsSync(popFile) ? JSON.parse(readFileSync(popFile, 'utf8')) : {}; // position -> { move: percent of games }
const key = (fen) => fen.split(' ').slice(0, 4).join(' ');

const eco = [], named = new Map();
for (const f of 'abcde') {
  for (const row of readFileSync(join(ROOT, `content/reference/${f}.tsv`), 'utf8').trim().split('\n').slice(1)) {
    const [code, name, pgn] = row.split('\t');
    const sans = pgn.replace(/\d+\.\s*/g, '').trim();
    eco.push([code, name, sans]);
    const g = new Chess();
    sans.split(' ').forEach((s) => g.move(s));
    named.set(key(g.fen()), name);
  }
}
/** Names each line after the deepest named variation it passes through and folds tiny groups together. */
function chapterise(c) {
  const names = c.lines.map((l) => l.moves.map((m) => named.get(key(m.fen))).filter(Boolean));
  const short = (n) => (n.includes(': ') ? n.split(': ')[1] : n).split(', ')[0].replace(/ (Variation|Defense|Attack|System)$/, '');
  const size = {};
  names.forEach((ns) => { for (const s of new Set(ns.map(short))) size[s] = (size[s] ?? 0) + 1; });
  c.lines.forEach((l, i) => {
    const mine = [...new Set(names[i].map(short))].reverse();
    l.chapter = mine.find((s) => size[s] >= 3 && size[s] <= 11) ?? 'Sidelines';
  });
  const final = {};
  c.lines.forEach((l) => { final[l.chapter] = (final[l.chapter] ?? 0) + 1; });
  c.lines.forEach((l) => { if (final[l.chapter] < 2) l.chapter = 'Sidelines'; });
}

let missing = 0;
for (const c of courses) {
  const s = c.side === 'white' ? 1 : -1;
  for (const l of c.lines) {
    const cps = [START, ...l.moves.map((m) => m.fen)].map((f) => { const e = evals[f]; if (!e) missing++; return e?.cp ?? 0; });
    // Where did the opponent go wrong? The first big swing in our favour.
    let mistake = -1, best = 0;
    l.moves.forEach((_, i) => {
      if ((i % 2 === 0) === (s === 1)) return;
      const gain = (clamp(cps[i + 1]) - clamp(cps[i])) * s;
      if (gain > best && best < 120) { best = gain; mistake = i; }
    });
    if (l.kind === 'trap' && best >= 50) l.mistake = mistake;
    const end = cps.at(-1);
    l.eval = Math.abs(end) > 90000 ? (end > 0 ? '#' : '-#') : +(end / 100).toFixed(1);
  }
  chapterise(c);
  for (const l of c.lines) {
    let at = key(START);
    l.moves = l.moves.map(({ san, note, uci, fen }, i) => {
      const p = (i % 2 === 0) === (s === 1) ? undefined : pop[at]?.[uci];
      at = key(fen);
      return p ? [san, note ?? '', p] : note ? [san, note] : [san];
    });
  }
}
if (missing) console.warn(`${missing} positions have no engine score. Run: npm run check:engine`);

writeFileSync(join(ROOT, 'src/data/courses.json'), JSON.stringify(courses));

mkdirSync(join(ROOT, 'public/data'), { recursive: true });
writeFileSync(join(ROOT, 'public/data/eco.json'), JSON.stringify(eco));
const n = courses.reduce((a, c) => a + c.lines.length, 0);
console.log(`${courses.length} courses, ${n} lines, ${eco.length} named openings`);
