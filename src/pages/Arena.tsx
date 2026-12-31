import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Chess } from 'chess.js';
import { AnimatePresence, motion } from 'motion/react';
import Board, { type Arrow, type Fx, type Move } from '../components/Board';
import MoveList from '../components/MoveList';
import { Coach, Icon, Page, useTitle } from '../components/ui';
import { START, allLines, courseBySlug, courses, isMine, posKey, type Side } from '../lib/content';
import { Engine, STRENGTHS, type Strength } from '../lib/engine';
import { usePace } from '../lib/store';
import { moveSound, play } from '../lib/sound';

let id = 3e6;
type Book = Map<string, { uci: string; san: string; w: number; mine: boolean }[]>;
function bookFor(slug: string, side: Side): Book {
  const b: Book = new Map();
  const lines = slug ? courseBySlug.get(slug)!.lines : allLines.filter((l) => l.side === side);
  for (const l of lines) l.moves.forEach((m, i) => {
    const k = posKey(m.before), list = b.get(k) ?? [];
    const e = list.find((x) => x.uci === m.uci);
    if (e) e.w++; else list.push({ uci: m.uci, san: m.san, w: 1, mine: isMine(l.side, i) });
    b.set(k, list);
  });
  return b;
}

export default function Arena() {
  const [q, setQ] = useSearchParams();
  const slug = courseBySlug.has(q.get('course') ?? '') ? q.get('course')! : '';
  const course = courseBySlug.get(slug);
  const from = q.get('line') ?? '';
  const side: Side = course?.side ?? (q.get('side') === 'black' ? 'black' : 'white');
  useTitle(course ? `Play the ${course.title}` : 'Play the computer');
  const pace = usePace();
  const opening = useMemo(() => { const g = new Chess(); try { from.split('_').filter(Boolean).forEach((m) => g.move(m)); } catch { return []; } return g.history(); }, [from]);
  const [sans, setSans] = useState<string[]>(opening);
  const [level, setLevel] = useState<Strength>(2);
  const [note, setNote] = useState<{ text: string; tone: 'book' | 'off' | 'info' } | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [hint, setHint] = useState<Arrow | null>(null);
  const [err, setErr] = useState('');
  const [view, setView] = useState<number | null>(null);
  const [try_, setTry] = useState(0);
  const eng = useRef<Engine | null>(null);
  const engine = () => (eng.current ??= new Engine());
  useEffect(() => () => { eng.current?.quit(); eng.current = null; }, []);
  const book = useMemo(() => bookFor(slug, side), [slug, side]);
  const game = useMemo(() => { const g = new Chess(); sans.forEach((s) => g.move(s)); return g; }, [sans]);
  const hist = useMemo(() => game.history({ verbose: true }), [game]);
  const me = side === 'white' ? 'w' : 'b';
  const over = game.isGameOver();
  const myTurn = game.turn() === me && !over;
  const inBook = book.get(posKey(game.fen()));
  const reset = () => { setSans(opening); setNote(null); setFx(null); setHint(null); setView(null); setErr(''); };
  useEffect(reset, [slug, side, from]); // eslint-disable-line

  const push = (m: Move, mine: boolean) => {
    const g = new Chess(game.fen());
    const v = g.move(m);
    moveSound(v.san);
    if (g.isCheckmate()) setFx({ kind: 'mate', sq: g.findPiece({ type: 'k', color: g.turn() })[0], id: ++id });
    else if (mine) setFx({ kind: 'good', sq: m.to, id: ++id });
    setHint(null); setView(null);
    setSans([...sans, v.san]);
  };

  useEffect(() => {
    if (myTurn || over) return;
    let live = true;
    const fen = game.fen(), t0 = Date.now();
    const answer = async () => {
      const opts = inBook?.filter((x) => !x.mine);
      if (opts?.length) {
        let r = Math.random() * opts.reduce((a, o) => a + o.w, 0);
        return opts.find((o) => (r -= o.w) <= 0)!.uci;
      }
      return (await engine().go(fen, level)).move;
    };
    answer().then((u) => {
      const wait = Math.max(0, 560 * pace - (Date.now() - t0));
      setTimeout(() => { if (live) push({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }, false); }, wait);
    }).catch(() => live && setErr('The computer opponent could not load. Check your connection and try again.'));
    return () => { live = false; };
  }, [sans, myTurn, over, side, slug, try_]); // eslint-disable-line

  const onMove = (m: Move) => {
    const opts = inBook?.filter((x) => x.mine);
    const uci = m.from + m.to + (m.promotion ?? '');
    if (opts?.length) {
      if (opts.some((o) => o.uci === uci)) setNote({ text: 'Book move.', tone: 'book' });
      else setNote({ text: `You left the book. The course plays ${opts.map((o) => o.san).join(' or ')} here.`, tone: 'off' });
    } else setNote(null);
    push(m, true);
  };
  const ask = async () => {
    const opts = inBook?.filter((x) => x.mine);
    const fen = game.fen();
    try {
      const u = opts?.[0]?.uci ?? (await engine().go(fen, 5)).move;
      setHint({ from: u.slice(0, 2), to: u.slice(2, 4), tone: 'hint' });
    } catch { setErr('The hint engine could not load. Check your connection and try again.'); }
  };
  const undo = () => { const n = sans.length - (myTurn || over && game.turn() === me ? 2 : 1); if (n >= opening.length) { setSans(sans.slice(0, n)); setNote(null); setFx(null); setHint(null); play('move'); } };
  const canUndo = sans.length - (myTurn ? 2 : 1) >= opening.length && (myTurn || over);

  const at = view ?? sans.length;
  const fen = at === sans.length ? game.fen() : at ? hist[at - 1].after : START;
  const lm = at ? { from: hist[at - 1].from, to: hist[at - 1].to } : null;
  const result = !over ? '' : game.isCheckmate() ? (game.turn() === me ? 'Checkmated. Take it back and try again.' : 'Checkmate. You won.') : 'Draw.';
  return (
    <Page className="play">
      <div className="stage">
        <div className="stage-board">
          <Board fen={fen} side={side} movable={myTurn && view === null ? me : null} onMove={onMove} lastMove={lm} fx={fx} pace={pace} arrows={hint && view === null ? [hint] : []}
            mated={game.isCheckmate() && view === null ? game.findPiece({ type: 'k', color: game.turn() })[0] : null} />
        </div>
        <section className="coach">
          <header className="lesson-head"><h1>{course ? `Play the ${course.title}` : opening.length ? 'Play on from here' : 'Play the computer'}</h1></header>
          <div className="say" aria-live="polite"><Coach>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={over ? 'o' : note?.text ?? (inBook ? 'b' : 'e')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
                {err ? <><p className="tip">{err}</p><button className="btn" onClick={() => { eng.current?.quit(); eng.current = null; setErr(''); setTry((n) => n + 1); }}>Try again</button></>
                  : over ? <p className="ask">{result}</p>
                  : note ? <p className={note.tone === 'off' ? 'tip' : 'ask'}>{note.text}</p>
                  : <p className="them">{inBook ? 'The computer answers with real lines from the course, including the mistakes. When the book ends, Stockfish takes over.' : 'You are out of the book. Stockfish is playing now.'}</p>}
              </motion.div>
            </AnimatePresence>
          </Coach></div>
          <MoveList sans={sans} shown={sans.length} at={at} onPick={(p) => setView(p >= sans.length ? null : p)} />
          <div className="tools">
            <button className="btn" onClick={ask} disabled={!myTurn}><Icon n="bulb" />Hint</button>
            <button className="btn" onClick={undo} disabled={!canUndo}><Icon n="back" />Take back</button>
            <button className="btn" onClick={reset}><Icon n="repeat" />New game</button>
          </div>
          <div className="pz-filters">
            <label>Opening
              <select id="ar-course" value={slug} onChange={(e) => setQ(e.target.value ? { course: e.target.value } : { side }, { replace: true })}>
                <option value="">Any opening</option>
                {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
              </select>
            </label>
            <label>Computer
              <select id="ar-level" value={level} onChange={(e) => setLevel(+e.target.value as Strength)}>
                {([1, 2, 3, 4, 5] as Strength[]).map((l) => <option key={l} value={l}>{STRENGTHS[l].name}</option>)}
              </select>
            </label>
            {!slug && <label>You play
              <select id="ar-side" value={side} onChange={(e) => setQ({ side: e.target.value, ...(from ? { line: from } : {}) }, { replace: true })}><option value="white">White</option><option value="black">Black</option></select>
            </label>}
          </div>
        </section>
      </div>
    </Page>
  );
}
