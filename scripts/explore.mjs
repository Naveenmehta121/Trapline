// Print engine choices after a move sequence. Usage: node scripts/explore.mjs "1. e4 e5 2. Nf3" ["another line" ...]
import { Chess } from 'chess.js';
import { pool } from './engine-lib.mjs';
const show = (cp) => Math.abs(cp) > 90000 ? `${cp < 0 ? '-' : ''}M${100000 - Math.abs(cp)}` : (cp / 100).toFixed(1);
const out = await pool(process.argv.slice(2), async (e, line) => {
  const g = new Chess();
  for (const t of line.replace(/\{[^}]*\}/g, '').split(/\s+/)) {
    const s = t.replace(/^\d+\.+/, '');
    if (s) try { g.move(s, { strict: false }); } catch { return `${line}\n  ILLEGAL ${s}`; }
  }
  const { final } = await e.analyse(g.fen(), { depth: 15, multipv: 2 });
  return `${g.history().slice(-4).join(' ')} (${g.turn()} to move)\n` + final.map((r) => {
    const h = new Chess(g.fen()), pv = [];
    for (const u of r.pv.slice(0, 13)) pv.push(h.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    return `  ${show(r.cp).padStart(5)}  ${pv.join(' ')}`;
  }).join('\n');
});
console.log(out.join('\n'));
