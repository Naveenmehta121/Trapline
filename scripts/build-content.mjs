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
    l.moves = l.moves.map(({ san, note }) => (note ? [san, note] : [san]));
  }
}
if (missing) console.warn(`${missing} positions have no engine score. Run: npm run check:engine`);

writeFileSync(join(ROOT, 'src/data/courses.json'), JSON.stringify(courses));

const eco = [];
for (const f of 'abcde') {
  for (const row of readFileSync(join(ROOT, `content/reference/${f}.tsv`), 'utf8').trim().split('\n').slice(1)) {
    const [code, name, pgn] = row.split('\t');
    eco.push([code, name, pgn.replace(/\d+\.\s*/g, '').trim()]);
  }
}
mkdirSync(join(ROOT, 'public/data'), { recursive: true });
writeFileSync(join(ROOT, 'public/data/eco.json'), JSON.stringify(eco));
const n = courses.reduce((a, c) => a + c.lines.length, 0);
console.log(`${courses.length} courses, ${n} lines, ${eco.length} named openings`);
