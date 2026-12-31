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

const eco = [];
for (const f of 'abcde') {
  for (const row of readFileSync(join(ROOT, `content/reference/${f}.tsv`), 'utf8').trim().split('\n').slice(1)) {
    const [code, name, pgn] = row.split('\t');
    const sans = pgn.replace(/\d+\.\s*/g, '').trim();
    eco.push([code, name, sans]);
  }
}
/** A line belongs to the chapter whose opening moves it follows the longest. */
function chapterise(c) {
  for (const l of c.lines) {
    const path = l.moves.map((m) => m.san).join(' ') + ' ';
    l.chapter = c.chapters.filter(([, p]) => path.startsWith(p + ' ')).sort((x, y) => y[1].length - x[1].length)[0]?.[0] ?? 'Other tries';
  }
  c.chapters = [...new Set(c.chapters.map(([n]) => n))];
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
    if (l.kind === 'trap' && best >= 40) l.mistake = mistake;
    // The advantage after every move, in tenths of a pawn from White's side. 999 means mate.
    l.adv = cps.slice(1).map((v) => (Math.abs(v) > 90000 ? Math.sign(v) * 999 : Math.max(-150, Math.min(150, Math.round(v / 10)))));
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
