import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import Board from '../components/Board';
import MoveList from '../components/MoveList';
import { Icon, Page, useTitle } from '../components/ui';
import { START, expand } from '../lib/content';
import { loadEco } from '../lib/puzzles';
import { moveSound } from '../lib/sound';
import { usePace } from '../lib/store';

type Row = [string, string, string];
const strip = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '');
const url = (r: { name: string; sans: string[] }, side: string) => `/line?${new URLSearchParams({ name: r.name, side, line: r.sans.join('_') })}`;

export default function Library() {
  useTitle('Library');
  const nav = useNavigate();
  const pace = usePace();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState(false);
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(40);
  const [sel, setSel] = useState<Row | null>(null);
  const [at, setAt] = useState(0);
  const [pgn, setPgn] = useState('');
  const [bad, setBad] = useState('');
  const q = useDeferredValue(text);
  useEffect(() => { loadEco().then((r) => { setRows(r); setSel(r.find((x) => x[1] === 'Italian Game') ?? r[0]); }, () => setErr(true)); }, []);
  const hits = useMemo(() => {
    const words = strip(q).split(' ').filter(Boolean);
    return (rows ?? []).filter((r) => { const hay = strip(`${r[0]} ${r[1]}`); return words.every((w) => hay.includes(w)); }).sort((a, b) => (words.length ? a[1].length - b[1].length : 0));
  }, [rows, q]);
  const moves = useMemo(() => (sel ? expand(sel[2].split(' ')) : []), [sel]);
  useEffect(() => { setAt(0); }, [sel]);
  // Play the opening through once when it is picked.
  useEffect(() => {
    if (!moves.length || at >= moves.length || at < 0) return;
    const t = setTimeout(() => { setAt(at + 1); }, (at === 0 ? 500 : 420) * pace);
    return () => clearTimeout(t);
  }, [at, moves, pace]);
  const [hold, setHold] = useState<number | null>(null);
  const shown = hold ?? at;
  const jump = (n: number) => { const v = Math.max(0, Math.min(moves.length, n)); setAt(moves.length); setHold(v); if (v) moveSound(moves[v - 1].san); };
  useEffect(() => setHold(null), [sel]);

  const practise = (side: string) => {
    try {
      const g = new Chess(); g.loadPgn(pgn.trim());
      if (g.getHeaders().FEN) throw new Error();
      const sans = g.history();
      if (!sans.length) throw new Error();
      nav(url({ name: 'Your line', sans }, side));
    } catch { setBad('Those moves could not be read. Paste them like this: 1. e4 e5 2. Nf3 Nc6'); }
  };
  if (err) return <Page><h1>The library didn’t load</h1><p>Check your connection, then reload the page.</p></Page>;
  return (
    <Page>
      <h1>Library</h1>
      <p className="lead">{rows ? rows.length.toLocaleString() : 'Thousands of'} named openings. Pick one to see it played, then drill it from either side.</p>
      <div className="lib">
        <section>
          <label className="find"><Icon n="search" /><input id="lib-q" type="search" placeholder="Name or ECO code, like Najdorf or B90" value={text} onChange={(e) => { setText(e.target.value); setLimit(40); }} aria-label="Search openings" /></label>
          {rows && !hits.length && <p>No opening is called “{q}”. Try a shorter word.</p>}
          <ul className="eco">
            {hits.slice(0, limit).map((r) => (
              <li key={r[1] + r[2]}><button aria-pressed={r === sel} onClick={() => setSel(r)}><span>{r[0]}</span><b>{r[1]}</b></button></li>
            ))}
          </ul>
          {hits.length > limit && <button className="btn" onClick={() => setLimit(limit + 80)}>Show more of {hits.length.toLocaleString()}</button>}
        </section>
        <aside>
          <Board fen={shown ? moves[shown - 1].after : START} lastMove={shown ? { from: moves[shown - 1].uci.slice(0, 2), to: moves[shown - 1].uci.slice(2, 4) } : null} pace={pace} label={sel?.[1]} />
          {sel && <>
            <h2>{sel[1]}</h2>
            <MoveList sans={moves.map((m) => m.san)} shown={moves.length} at={shown} onPick={jump} />
            <div className="row">
              <button className="btn" onClick={() => jump(shown - 1)} disabled={!shown} aria-label="Previous move"><Icon n="back" /></button>
              <button className="btn" onClick={() => jump(shown + 1)} disabled={shown >= moves.length} aria-label="Next move"><Icon n="next" /></button>
              <Link className="btn go" to={url({ name: sel[1], sans: moves.map((m) => m.san) }, 'white')}>Drill as White</Link>
              {moves.length > 1 && <Link className="btn go" to={url({ name: sel[1], sans: moves.map((m) => m.san) }, 'black')}>Drill as Black</Link>}
            </div>
          </>}
        </aside>
      </div>
      <section className="own">
        <h2>Drill your own line</h2>
        <p className="lead">Paste moves from a book, a video or your last game. The link you get can be shared with friends.</p>
        <textarea id="own-pgn" rows={3} value={pgn} onChange={(e) => { setPgn(e.target.value); setBad(''); }} placeholder="1. e4 e5 2. Nf3 Nc6 3. Bc4" aria-label="Your moves" />
        {bad && <p className="tip" role="alert">{bad}</p>}
        <div className="row"><button className="btn" onClick={() => practise('white')} disabled={!pgn.trim()}>Drill as White</button><button className="btn" onClick={() => practise('black')} disabled={!pgn.trim()}>Drill as Black</button></div>
      </section>
    </Page>
  );
}
