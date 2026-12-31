import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QuickPuzzle from '../components/QuickPuzzle';
import { Count, Page, useTitle } from '../components/ui';
import { courseBySlug, courses } from '../lib/content';
import { loadPuzzles, type Puzzle } from '../lib/puzzles';
import { getState, recordPuzzle, useStore } from '../lib/store';

const LEVEL = { 1: 'Warm-up', 2: 'Tactician', 3: 'Deep trap' } as const;
/** Unsolved first, then the ones that needed help, then everything again. */
function pick(list: Puzzle[], not?: string): Puzzle | undefined {
  const { solved } = getState().puzzles;
  const pool = list.filter((p) => p.id !== not);
  for (const want of [undefined, 1, 2]) {
    const c = pool.filter((p) => solved[p.id] === want);
    if (c.length) return c[Math.floor(Math.random() * c.length)];
  }
  return list[0];
}

export default function Puzzles() {
  useTitle('Puzzles');
  const [q, setQ] = useSearchParams();
  const opening = q.get('opening') ?? '';
  const level = q.get('level') ?? '';
  const [all, setAll] = useState<Puzzle[] | null>(null);
  const [err, setErr] = useState(false);
  const [cur, setCur] = useState<Puzzle>();
  const [turn, setTurn] = useState(0);
  const stats = useStore((s) => s.puzzles);
  useEffect(() => { loadPuzzles().then(setAll, () => setErr(true)); }, []);
  const list = useMemo(() => (all ?? []).filter((p) => (!opening || p.o === opening) && (!level || String(p.lv) === level)), [all, opening, level]);
  useEffect(() => { setCur(pick(list)); setTurn((t) => t + 1); }, [list]);
  const next = () => { setCur((c) => pick(list, c?.id)); setTurn((t) => t + 1); };
  const solved = useCallback((clean: boolean) => { if (cur) recordPuzzle(cur.id, clean); }, [cur]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(q); if (v) n.set(k, v); else n.delete(k); setQ(n, { replace: true }); };
  const counts = useMemo(() => (all ?? []).reduce<Record<string, number>>((a, p) => ((a[p.o] = (a[p.o] ?? 0) + 1), a), {}), [all]);

  const filters = (
    <div className="pz-filters">
      <label>Opening
        <select id="pz-opening" value={opening} onChange={(e) => set('opening', e.target.value)}>
          <option value="">All openings</option>
          {courses.filter((c) => counts[c.slug]).map((c) => <option key={c.slug} value={c.slug}>{c.title} ({counts[c.slug]})</option>)}
        </select>
      </label>
      <label>Level
        <select id="pz-level" value={level} onChange={(e) => set('level', e.target.value)}>
          <option value="">Mixed</option>
          {([1, 2, 3] as const).map((l) => <option key={l} value={l}>{LEVEL[l]}</option>)}
        </select>
      </label>
      <p className="scores"><span><b><Count to={stats.streak} /></b> in a row</span><span><b><Count to={stats.best} /></b> best</span><span><b><Count to={Object.keys(stats.solved).length} /></b> solved</span></p>
    </div>
  );
  if (err) return <Page><h1>Puzzles didn’t load</h1><p>Check your connection and try again.</p><button className="btn go" onClick={() => { setErr(false); loadPuzzles().then(setAll, () => setErr(true)); }}>Try again</button></Page>;
  if (!all) return <Page><h1>Loading puzzles</h1></Page>;
  if (!cur) return <Page><h1>No puzzles match</h1><p>Try a different opening or level.</p>{filters}</Page>;
  const c = courseBySlug.get(cur.o)!;
  const them = c.side === 'white' ? 'Black' : 'White';
  return (
    <Page className="play">
      <QuickPuzzle key={cur.id + turn} fen={cur.fen} moves={cur.m} side={c.side} onSolved={solved}
        intro={(ok) => (
          <>
            <p className="crumb">{LEVEL[cur.lv]} from the {c.title}</p>
            <h1>{ok ? 'Solved' : cur.mate ? `Mate in ${cur.mate}` : `Punish ${them}’s mistake`}</h1>
            <p className="lead">{ok ? (cur.mate ? 'Checkmate.' : 'That leaves you with a decisive advantage.') : `You play ${c.side === 'white' ? 'White' : 'Black'}. Only one move works.`}</p>
          </>
        )}
        after={<button className="btn go" autoFocus onClick={next}>Next puzzle</button>} extra={filters} />
    </Page>
  );
}
