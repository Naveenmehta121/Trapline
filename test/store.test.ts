import { beforeEach, describe, expect, it } from 'vitest';
import { allLines, lineKey } from '../src/lib/content';
import * as store from '../src/lib/store';

const line = allLines[0];
describe('progress', () => {
  beforeEach(() => store.resetData());
  it('counts a line as known after two clean runs from memory', () => {
    store.recordRun(line, 0, true);
    expect(store.statusOf(store.getState(), line)).toBe('learning');
    store.recordRun(line, 0, false); store.recordRun(line, 0, false);
    expect(store.statusOf(store.getState(), line)).toBe('known');
    store.recordRun(line, 3, false);
    expect(store.statusOf(store.getState(), line)).toBe('learning');
  });
  it('brings lines back when due and leaves the schedule alone on a guided replay', () => {
    const due = store.recordRun(line, 0, true);
    expect(store.dueLines(store.getState())).toHaveLength(0);
    expect(store.dueLines(store.getState(), +due + 1)).toEqual([line]);
    expect(+store.recordRun(line, 0, true)).toBe(+due);
  });
  it('finds the longest run of days, over a month end', () => {
    const days = { '2026-01-30': 1, '2026-01-31': 2, '2026-02-01': 1, '2026-02-03': 4, '2026-02-04': 1 };
    expect(store.bestStreak({ ...store.getState(), days })).toBe(3);
    expect(store.bestStreak({ ...store.getState(), days: {} })).toBe(0);
  });
  it('survives backup and restore, and rejects other files', () => {
    store.recordRun(line, 0, false); store.recordPuzzle('x', true);
    const text = store.exportData();
    store.resetData();
    store.importData(text);
    expect(store.getState().lines[lineKey(line)].clean).toBe(1);
    expect(store.dayStreak(store.getState())).toBe(1);
    expect(() => store.importData('{"a":1}')).toThrow();
  });
});
