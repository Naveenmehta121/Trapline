import { useSyncExternalStore } from 'react';
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import { lineByKey, lineKey, type Course, type Line } from './content';

const KEY = 'trapline.v1';
export type LineRecord = { card: Card; clean: number; runs: number };
export type Settings = {
  theme: 'system' | 'light' | 'dark'; board: 'dusk' | 'birch' | 'moss' | 'slate'; sound: boolean; pace: 'calm' | 'normal' | 'quick';
};
export type State = {
  lines: Record<string, LineRecord>;
  puzzles: { solved: Record<string, 1 | 2>; streak: number; best: number };
  sprintBest: number;
  days: Record<string, number>;
  settings: Settings;
};
const fresh = (): State => ({
  lines: {}, puzzles: { solved: {}, streak: 0, best: 0 }, sprintBest: 0, days: {},
  settings: { theme: 'system', board: 'dusk', sound: true, pace: 'normal' },
});

function merge(data: Partial<State>): State {
  const f = fresh();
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
  return { seen: st.filter((x) => x !== 'new').length, known: st.filter((x) => x === 'known').length, total: st.length };
};

export function recordPuzzle(id: string, clean: boolean) {
  const streak = clean ? state.puzzles.streak + 1 : 0;
  set({
    puzzles: {
      solved: { ...state.puzzles.solved, [id]: clean || state.puzzles.solved[id] === 2 ? 2 : 1 },
      streak, best: Math.max(streak, state.puzzles.best),
    },
    ...tick(),
  });
}
export function recordSprint(score: number) {
  const isBest = score > state.sprintBest;
  set({ sprintBest: Math.max(score, state.sprintBest), ...(score ? tick() : {}) });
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

export function saveSettings(p: Partial<Settings>) {
  set({ settings: { ...state.settings, ...p } });
  const t = state.settings.theme;
  if (t === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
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
