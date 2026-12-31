// Notes how often club players choose each opponent move in our lines, counted from real games.
// Usage: BOOK=book.tsv node scripts/popularity.mjs   (rows: position <tab> uci:whiteWins:draws:blackWins,...)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { ROOT, loadCourses } from './content-lib.mjs';

const key = (fen) => fen.split(' ').slice(0, 4).join(' ');
const book = new Map(readFileSync(process.env.BOOK, 'utf8').split('\n').map((r) => r.split('\t')));
const out = {};
for (const c of loadCourses().courses) for (const l of c.lines) {
  let at = key(new Chess().fen());
  l.moves.forEach((m, i) => {
    if ((i % 2 === 0) !== (c.side === 'white')) {
      const rows = (book.get(at) ?? '').split(',').filter(Boolean).map((x) => { const [u, w, d, b] = x.split(':'); return [u, +w + +d + +b]; });
      const n = rows.reduce((a, r) => a + r[1], 0), mine = rows.find((r) => r[0] === m.uci)?.[1] ?? 0;
      if (n >= 100 && mine / n >= 0.01) (out[at] ??= {})[m.uci] = Math.round((mine / n) * 100);
    }
    at = key(m.fen);
  });
}
writeFileSync(join(ROOT, 'content/popularity.json'), JSON.stringify(out));
console.log(Object.keys(out).length, 'positions');
