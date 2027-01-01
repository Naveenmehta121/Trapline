import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QuickPuzzle from '../components/QuickPuzzle';
import { Count, Page, XpBar, useTitle } from '../components/ui';
import { courseBySlug, courses } from '../lib/content';
import { loadPuzzles, type Puzzle } from '../lib/puzzles';
import { getState, puzzleRating, recordPuzzle, useStore } from '../lib/store';

const BANDS = { easy: ['Easy', 0, 1100], medium: ['Medium', 1100, 1600], hard: ['Hard', 1600, 9999] } as const;
const THEME: Record<string, string> = { smotheredMate: 'Smothered mate', discoveredAttack: 'Discovered attack', doubleCheck: 'Double check', fork: 'Fork', pin: 'Pin', skewer: 'Skewer', trappedPiece: 'Trapped piece', deflection: 'Deflection', attraction: 'Attraction', sacrifice: 'Sacrifice', hangingPiece: 'Loose piece', quietMove: 'Quiet move', exposedKing: 'Exposed king', attackingF2F7: 'Weak f-pawn' };
/** Unsolved first, then the ones that needed help, then everything again. "For you" stays close to your own rating. */
function pick(all: Puzzle[], near: boolean, not?: string): Puzzle | undefined {
  const s = getState(), { solved } = s.puzzles, me = puzzleRating(s);
  const list = near && all.length > 30 ? all.filter((p) => !solved[p.id]).sort((a, b) => Math.abs(a.r - me) - Math.abs(b.r - me)).slice(0, 24) : all;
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
  const rating = useStore(puzzleRating);
  useEffect(() => { loadPuzzles().then(setAll, () => setErr(true)); }, []);
  const list = useMemo(() => (all ?? []).filter((p) => (!opening || p.o === opening) && (!(level in BANDS) || (p.r >= BANDS[level as 'easy'][1] && p.r < BANDS[level as 'easy'][2]))), [all, opening, level]);
  useEffect(() => { setCur(pick(list, !level)); setTurn((t) => t + 1); }, [list]); // eslint-disable-line
  const next = () => { scrollTo({ top: 0 }); setCur((c) => pick(list, !level, c?.id)); setTurn((t) => t + 1); };
  const solved = useCallback((clean: boolean) => { if (cur) recordPuzzle(cur.id, clean, cur.o, cur.r); }, [cur]);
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
          <option value="">For you</option>
          {Object.entries(BANDS).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}
        </select>
      </label>
      <p className="scores"><span><b className="t-gold"><Count to={rating} /></b>your rating</span><span><b><Count to={stats.streak} /></b>in a row</span><span><b><Count to={Object.keys(stats.solved).length} /></b>solved</span></p>
    </div>
  );
  if (err) return <Page><h1>Puzzles didn’t load</h1><p>Check your connection and try again.</p><button className="btn go" onClick={() => { setErr(false); loadPuzzles().then(setAll, () => setErr(true)); }}>Try again</button></Page>;
  if (!all) return <Page><h1>Loading puzzles</h1></Page>;
  if (!cur) return <Page><h1>No puzzles match</h1><p>Try a different opening or level.</p>{filters}</Page>;
  const c = courseBySlug.get(cur.o)!;
  const them = c.side === 'white' ? 'Black' : 'White';
  return (
    <Page className="play">
      <QuickPuzzle coach={{ task: <><b>{cur.mate ? `Mate in ${cur.mate}.` : `Punish ${them}’s mistake.`}</b> You play {c.side === 'white' ? 'White' : 'Black'}. Find the best move.</>, done: cur.mate ? 'Checkmate. Well played.' : 'Well found. That is the best move.' }}
        key={cur.id + turn} fen={cur.fen} moves={cur.m} side={c.side} onSolved={solved} onNext={next}
        intro={(ok) => (
          <>
            <p className="chips"><span className="chip risk">Rated {cur.r}</span>{ok && <span className="chip">{c.title}</span>}{ok && THEME[cur.t] && <span className="chip trap">{THEME[cur.t]}</span>}</p>
            <h1>{ok ? 'Solved' : c.title}</h1>
            {ok && <><XpBar /><p className="faint"><a href={`https://lichess.org/training/${cur.id}`} target="_blank" rel="noreferrer">See this puzzle on Lichess</a></p></>}
          </>
        )}
        after={<button className="btn go" autoFocus onClick={next}>Next puzzle</button>} extra={filters} />
    </Page>
  );
}
