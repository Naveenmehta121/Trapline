// Parses content/openings/*.txt into plain objects and validates every move with chess.js.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'content/openings');

export const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-');

/** "1. e4 {note} e5 2. Nf3" -> [{san, note?}] */
function parseMoves(text) {
  const moves = [];
  for (const [, note, token] of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (note !== undefined) {
      if (moves.length) moves.at(-1).note = note.trim();
    } else {
      const san = token.replace(/^\d+\.+/, '');
      if (san) moves.push({ san });
    }
  }
  return moves;
}

function parseCourse(slug, text) {
  const [head, ...blocks] = text.split(/^== /m);
  const course = { slug, ideas: [], chapters: [], lines: [] };
  for (const row of head.split('\n')) {
    const m = row.match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    if (m[1] === 'idea') course.ideas.push(m[2]);
    else if (m[1] === 'chapter') course.chapters.push(m[2].split(' | '));
    else course[m[1]] = m[2];
  }
  const errors = [];
  const inherited = new Map(); // fen -> note, so shared opening moves are written once
  for (const block of blocks) {
    const rows = block.split('\n');
    const h = rows[0].match(/^(theory|trap):\s*(.*?)(?:\s+#([\w-]+))?\s*$/);
    if (!h) { errors.push(`${slug}: bad heading "${rows[0]}"`); continue; }
    const line = { id: slugify(h[2]), kind: h[1], name: h[2], pattern: h[3] ?? null };
    let body = '';
    for (const row of rows.slice(1)) {
      if (row.startsWith('#')) continue;
      const m = row.match(/^(goal|takeaway):\s*(.*)$/);
      if (m) line[m[1]] = m[2]; else body += ' ' + row;
    }
    const where = `${slug}/${line.id}`;
    if (!line.goal) errors.push(`${where}: missing goal`);
    if (!line.takeaway) errors.push(`${where}: missing takeaway`);
    if (line.kind === 'trap' && !line.pattern) errors.push(`${where}: trap without #pattern`);
    const chess = new Chess();
    line.moves = [];
    for (const { san, note } of parseMoves(body)) {
      let mv;
      try { mv = chess.move(san, { strict: false }); } catch {
        errors.push(`${where}: illegal move ${san} after ${line.moves.map((m) => m.san).join(' ')}`);
        break;
      }
      const fen = chess.fen();
      if (note) inherited.set(fen, note);
      const out = { san: mv.san, uci: mv.lan, fen };
      const n = note ?? inherited.get(fen);
      if (n) out.note = n;
      line.moves.push(out);
    }
    if (/#$/.test(line.moves.at(-1)?.san ?? '')) line.mate = true;
    course.lines.push(line);
  }
  const ids = course.lines.map((l) => l.id);
  if (new Set(ids).size !== ids.length) errors.push(`${slug}: duplicate line names`);
  return { course, errors };
}

export function loadCourses(only) {
  const courses = [], errors = [];
  for (const f of readdirSync(DIR).filter((f) => f.endsWith('.txt')).sort()) {
    const slug = f.slice(0, -4);
    if (only?.length && !only.includes(slug)) continue;
    const r = parseCourse(slug, readFileSync(join(DIR, f), 'utf8'));
    courses.push(r.course);
    errors.push(...r.errors);
  }
  return { courses, errors };
}
