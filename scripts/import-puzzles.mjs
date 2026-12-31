// Picks opening puzzles for every course from the Lichess puzzle database (CC0).
// Usage: node scripts/import-puzzles.mjs lichess_db_puzzle.csv   (https://database.lichess.org/#puzzles, unpacked)
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { ROOT, loadCourses } from './content-lib.mjs';

const PER = 160;
// Opening tags per course. The first match wins, so narrow openings come before the wide ones they belong to.
const TAGS = {
  'fried-liver': /Italian_Game_Two_Knights|Italian_Game_Knight_Attack|Fried_Liver|Italian_Game_Anti-Fried/, 'evans-gambit': /Evans_Gambit/,
  'scotch-game': /^Scotch_Game|Italian_Game_Scotch_Gambit/, 'italian-game': /^Italian_Game|^Philidor|^Hungarian_Opening/, 'danish-gambit': /Danish|Center_Game/,
  'smith-morra': /Smith-Morra/, 'kings-gambit': /^Kings_Gambit/, 'vienna-gambit': /^Vienna|^Bishops_Opening_Vienna/, 'jobava-london': /Rapport-Jobava/, 'london-system': /London_System/,
  'queens-gambit': /^Queens_Gambit|^Slav|^Semi-Slav/, 'ruy-lopez': /^Ruy_Lopez/, 'beat-the-caro-kann': /^Caro-Kann/, 'beat-the-french': /^French/, 'beat-the-dutch': /^Dutch/,
  'stafford-gambit': /Stafford/, 'englund-gambit': /^Englund/, 'budapest-gambit': /Budapest/, 'albin-countergambit': /Albin/, 'kings-indian': /^Kings_Indian_Defense/,
  'italian-black': /^Italian_Game/, 'queens-gambit-declined': /^Queens_Gambit_Declined/, 'caro-kann': /^Caro-Kann/, 'french-defence': /^French/, 'sicilian-defence': /^Sicilian/,
  scandinavian: /^Scandinavian/, 'ruy-lopez-black': /^Ruy_Lopez/, 'survival-kit': /^Bishops_Opening|Wayward_Queen|Napoleon_Attack|^Center_Game|^Kings_Pawn_Game/,
};
const { courses } = loadCourses();
const bins = new Map(courses.map((c) => [c.slug, []]));
for await (const row of createInterface({ input: createReadStream(process.argv[2]) })) {
  const [id, fen, moves, rating, dev, pop, plays, themes, , tags] = row.split(',');
  if (!tags || +pop < 88 || +plays < 300 || +dev > 95 || +rating < 600 || +rating > 2300 || +fen.split(' ')[5] > 18) continue;
  const solver = fen.split(' ')[1] === 'w' ? 'black' : 'white';
  const t = tags.split(' ');
  for (const c of courses) {
    if (c.side !== solver || !t.some((x) => TAGS[c.slug]?.test(x))) continue;
    bins.get(c.slug).push({ id, fen, m: moves.split(' '), r: +rating, th: themes.split(' '), ply: +fen.split(' ')[5], q: +pop + Math.log10(+plays) * 3 });
    break;
  }
}
const SHOW = ['smotheredMate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'discoveredAttack', 'doubleCheck', 'fork', 'pin', 'skewer', 'trappedPiece', 'deflection', 'attraction', 'sacrifice', 'hangingPiece', 'quietMove', 'exposedKing', 'attackingF2F7'];
const out = [];
for (const c of courses) {
  // An even ladder of ratings, early positions first, no theme repeated too often.
  const picks = [], step = 100;
  const list = bins.get(c.slug).sort((a, b) => b.q - b.ply * 2 - (a.q - a.ply * 2));
  const groups = new Map();
  for (const p of list) { const k = Math.floor(p.r / step); groups.set(k, [...(groups.get(k) ?? []), p]); }
  const each = Math.ceil(PER / Math.max(1, groups.size));
  for (let pass = each; picks.length < PER && pass < 2000; pass += each) for (const g of groups.values()) {
    for (const p of g) { if (picks.length >= PER || g.taken >= pass) break; if (p.used) continue; p.used = true; g.taken = (g.taken ?? 0) + 1; picks.push(p); }
    g.taken ??= 0;
  }
  for (const p of picks) {
    const g = new Chess(p.fen);
    for (const u of p.m) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    out.push({ id: p.id, o: c.slug, fen: p.fen, m: p.m, r: p.r, mate: g.isCheckmate() ? p.m.length / 2 : 0, t: SHOW.find((x) => p.th.includes(x)) ?? '' });
  }
  console.log(c.slug.padEnd(24), bins.get(c.slug).length, '->', picks.length);
}
writeFileSync(join(ROOT, 'public/data/puzzles.json'), JSON.stringify(out).replaceAll('},{', '},\n{'));
