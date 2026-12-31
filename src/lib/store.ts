import { useSyncExternalStore } from 'react';
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import { lineByKey, lineKey, type Course, type Line } from './content';

const KEY = 'trapline.v1';
export type LineRecord = { card: Card; clean: number; runs: number };
export type Settings = {
  theme: 'system' | 'light' | 'dark'; board: 'green' | 'brown' | 'blue' | 'grey'; sound: boolean; pace: 'calm' | 'normal' | 'quick';
};
export type State = {
  lines: Record<string, LineRecord>;
  puzzles: { solved: Record<string, 1 | 2>; by?: Record<string, number>; rating?: number; streak: number; best: number };
  sprintBest: number;
  xp: number;
  days: Record<string, number>;
  settings: Settings;
};
const fresh = (): State => ({
  lines: {}, puzzles: { solved: {}, streak: 0, best: 0 }, sprintBest: 0, xp: 0, days: {},
  settings: { theme: 'dark', board: 'green', sound: true, pace: 'normal' },
});

export const BOARDS = ['green', 'brown', 'blue', 'grey'] as const;
function merge(data: Partial<State>): State {
  const f = fresh();
  const map = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
  data = map(data) ? { ...data } : {};
  // Damaged or hand-edited data must not break the app: anything of the wrong kind falls back to its default.
  for (const k of ['lines', 'puzzles', 'days', 'settings'] as const) if (!map(data[k])) delete data[k];
  for (const k of ['xp', 'sprintBest'] as const) if (!num(data[k])) delete data[k];
  if (data.lines) data.lines = Object.fromEntries(Object.entries(data.lines).filter(([, r]) => map(r) && map(r.card) && Number.isFinite(+new Date(r.card.due))));
  if (data.days) data.days = Object.fromEntries(Object.entries(data.days).filter(([k, n]) => /^\d{4}-\d\d-\d\d$/.test(k) && num(n)));
  if (data.puzzles) {
    const p = data.puzzles = { ...data.puzzles };
    if (!map(p.solved)) p.solved = {};
    if (!map(p.by)) delete p.by;
    if (!num(p.rating)) delete p.rating;
    if (!num(p.streak)) p.streak = 0;
    if (!num(p.best)) p.best = 0;
  }
  if (data.settings) {
    const s = data.settings = { ...data.settings };
    if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = f.settings.theme;
    if (!['calm', 'normal', 'quick'].includes(s.pace)) s.pace = f.settings.pace;
    if (typeof s.sound !== 'boolean') s.sound = f.settings.sound;
  }
  if (data.settings && !BOARDS.includes(data.settings.board)) data.settings.board = 'green';
  return { ...f, ...data, puzzles: { ...f.puzzles, ...data.puzzles }, settings: { ...f.settings, ...data.settings } };
}
function load(): State {
  try { return merge(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return fresh(); }
}

let state = load();
const subs = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ }
  subs.forEach((f) => f());
}
export const getState = () => state;
export const useStore = <T,>(pick: (s: State) => T): T =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => pick(state));

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tick = (n = 1) => ({ days: { ...state.days, [today()]: (state.days[today()] ?? 0) + n } });

const scheduler = fsrs({ request_retention: 0.9 });

export const RANKS = [['Pawn', 1], ['Knight', 4], ['Bishop', 8], ['Rook', 13], ['Queen', 20], ['King', 30]] as const;
/** Levels get a little longer each time. The rank is the piece you have grown into. */
export function levelOf(xp: number) {
  let n = 1, need = 60, left = xp;
  while (left >= need) { left -= need; n++; need = Math.round((60 + n * 25) / 5) * 5; }
  const rank = RANKS.filter(([, at]) => n >= at).at(-1)![0];
  return { n, rank, left, need, part: left / need };
}
/** What the last exercise earned, so the result card can show it. */
export let earned = 0;
const gain = (n: number) => { earned = n; return { xp: state.xp + n }; };

/** Record a run of a line. A guided first run only introduces it; a recall run is graded by mistakes. */
export function recordRun(line: Line, mistakes: number, guided: boolean) {
  const k = lineKey(line);
  const old = state.lines[k];
  const card = old?.card ?? createEmptyCard();
  const grade: Grade = guided ? Rating.Hard : mistakes === 0 ? Rating.Good : mistakes <= 2 ? Rating.Hard : Rating.Again;
  // Repeating the guided lesson of a line you already know should not disturb its schedule.
  const next = guided && old ? card : scheduler.next(card, new Date(), grade).card;
  set({
    lines: { ...state.lines, [k]: { card: next, runs: (old?.runs ?? 0) + 1, clean: guided ? old?.clean ?? 0 : mistakes === 0 ? (old?.clean ?? 0) + 1 : 0 } },
    ...tick(),
    ...gain(guided ? (old ? 4 : 15) : mistakes === 0 ? 25 : mistakes <= 2 ? 12 : 6),
  });
  return new Date(next.due);
}

export type Status = 'new' | 'learning' | 'known';
export const statusOf = (s: State, l: Line): Status => {
  const r = s.lines[lineKey(l)];
  return !r ? 'new' : r.clean >= 2 ? 'known' : 'learning';
};
export const dueLines = (s: State, now = Date.now()) =>
  Object.entries(s.lines)
    .filter(([k, r]) => lineByKey.has(k) && new Date(r.card.due).getTime() <= now)
    .sort((a, b) => +new Date(a[1].card.due) - +new Date(b[1].card.due))
    .map(([k]) => lineByKey.get(k)!);
export const progressOf = (s: State, c: Course) => {
  const st = c.lines.map((l) => statusOf(s, l));
  return { seen: st.filter((x) => x !== 'new').length, known: st.filter((x) => x === 'known').length, total: st.length, score: st.reduce((a, x) => a + (x === 'known' ? 1 : x === 'learning' ? 0.4 : 0), 0) / st.length };
};
export const lineRuns = (s: State, l: Line) => s.lines[lineKey(l)]?.runs ?? 0;
export const PUZZLES_EACH = 160;
/** Puzzle ids carry no opening, so solved counts are kept per opening. */
export const puzzleProgress = (s: State, slug: string) => ({ done: Math.min(PUZZLES_EACH, s.puzzles.by?.[slug] ?? 0), total: PUZZLES_EACH });

export const puzzleRating = (s: State) => Math.round(s.puzzles.rating ?? 1000);
export function recordPuzzle(id: string, clean: boolean, slug = '', level = 1000) {
  const mine = state.puzzles.rating ?? 1000, tries = Object.keys(state.puzzles.solved).length;
  const expected = 1 / (1 + 10 ** ((level - mine) / 400));
  const fresh = !state.puzzles.solved[id];
  const streak = clean ? state.puzzles.streak + 1 : 0;
  set({
    puzzles: {
      rating: fresh ? Math.max(400, mine + (tries < 20 ? 60 : 24) * (+clean - expected)) : mine,
      by: slug && fresh ? { ...state.puzzles.by, [slug]: (state.puzzles.by?.[slug] ?? 0) + 1 } : state.puzzles.by,
      solved: { ...state.puzzles.solved, [id]: clean || state.puzzles.solved[id] === 2 ? 2 : 1 },
      streak, best: Math.max(streak, state.puzzles.best),
    },
    ...tick(),
    ...gain(clean ? 10 : 3),
  });
}
export function recordSprint(score: number) {
  const isBest = score > state.sprintBest;
  set({ sprintBest: Math.max(score, state.sprintBest), ...(score ? { ...tick(), ...gain(score * 2) } : {}) });
  return isBest;
}

/** Days in a row with at least one exercise. Today still counts as open until midnight. */
export function dayStreak(s: State): number {
  let n = 0;
  const d = new Date();
  if (!s.days[today(d)]) d.setDate(d.getDate() - 1);
  while (s.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** The longest run of days so far. */
export function bestStreak(s: State): number {
  let best = 0, run = 0, prev = '';
  for (const k of Object.keys(s.days).filter((k) => s.days[k]).sort()) {
    const [y, m, d] = k.split('-').map(Number);
    run = today(new Date(y, m - 1, d - 1)) === prev ? run + 1 : 1;
    prev = k; best = Math.max(best, run);
  }
  return best;
}

export function saveSettings(p: Partial<Settings>) {
  set({ settings: { ...state.settings, ...p } });
  const t = state.settings.theme;
  document.documentElement.dataset.theme = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
}
export const exportData = () => JSON.stringify(state, null, 1);
export function importData(text: string) {
  const d = JSON.parse(text);
  if (!d || typeof d !== 'object' || typeof d.lines !== 'object' || !d.settings) throw new Error('not a TrapLine backup');
  for (const [k, r] of Object.entries(d.lines as Record<string, LineRecord>)) if (!r?.card?.due) delete d.lines[k];
  set(merge(d));
}
export const resetData = () => set({ ...fresh(), settings: state.settings });

export const PACE = { calm: 1.5, normal: 1, quick: 0.6 };
export const usePace = () => PACE[useStore((s) => s.settings.pace)];
