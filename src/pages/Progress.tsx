import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { MiniBoard } from '../components/Board';
import { Count, Icon, Meter, Page, useTitle } from '../components/ui';
import { deleteAccount, logOut, sayError, useUser } from '../lib/account';
import { StreakCard } from '../components/Streak';
import { rankUrl } from '../components/pieces';
import { START, courses, lineByKey } from '../lib/content';
import { dayStreak, exportData, importData, levelOf, progressOf, puzzleRating, resetData, saveSettings, today, useStore, type Settings, type State } from '../lib/store';
import { play } from '../lib/sound';

const WEEKS = 16;
const kinds = (s: State, k: string) => Object.keys(s.lines).filter((x) => lineByKey.get(x)?.kind === k).length;
const BADGES: [string, string, string, (s: State) => boolean][] = [
  ['wP', 'First steps', 'Learn one line', (s) => Object.keys(s.lines).length >= 1],
  ['bP', 'Trapper', 'Learn 10 traps', (s) => kinds(s, 'trap') >= 10],
  ['wB', 'Theorist', 'Learn 25 theory lines', (s) => kinds(s, 'theory') >= 25],
  ['wN', 'One week', 'Practise 7 days in a row', (s) => dayStreak(s) >= 7],
  ['bN', 'Sharp eyes', 'Solve 100 puzzles', (s) => Object.keys(s.puzzles.solved).length >= 100],
  ['wR', 'By heart', 'Know 50 lines', (s) => Object.values(s.lines).filter((r) => r.clean >= 2).length >= 50],
  ['bQ', 'Fast hands', 'Score 25 in a sprint', (s) => s.sprintBest >= 25],
  ['wK', 'Full repertoire', 'Finish a whole opening', (s) => courses.some((c) => progressOf(s, c).seen === c.lines.length)],
];
export default function Progress() {
  useTitle('Progress');
  const s = useStore((x) => x), user = useUser();
  const [msg, setMsg] = useState('');
  const [sure, setSure] = useState(false), [leave, setLeave] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const rows = courses.map((c) => ({ c, p: progressOf(s, c) })).filter((r) => r.p.seen).sort((a, b) => b.p.seen - a.p.seen);
  const lvl = levelOf(s.xp);
  const known = rows.reduce((a, r) => a + r.p.known, 0);
  const cells = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    return Array.from({ length: WEEKS * 7 }, () => { const k = today(d), future = d > new Date(); d.setDate(d.getDate() + 1); return { k, n: s.days[k] ?? 0, future }; });
  }, [s.days]);
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
    a.download = `trapline-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg('Backup saved to your downloads.');
  };
  const load = async (f?: File) => {
    if (!f) return;
    try { importData(await f.text()); setMsg('Progress restored.'); play('win'); } catch { setMsg('That file is not a TrapLine backup.'); }
    file.current!.value = '';
  };
  const Pick = <K extends keyof Settings>({ k, label, opts }: { k: K; label: string; opts: [Settings[K], string][] }) => (
    <div className="setting"><span>{label}</span><div className="seg" role="group" aria-label={label}>{opts.map(([v, t]) => <button key={String(v)} aria-pressed={s.settings[k] === v} onClick={() => { saveSettings({ [k]: v } as Partial<Settings>); play('move'); }}>{t}</button>)}</div></div>
  );
  return (
    <Page>
      <div className="me-head">
        <h1>{user?.name || 'Progress'}</h1>
        {user ? <p><span>{user.email}</span><button className="b2" onClick={() => void logOut()}>Log out</button></p> : <Link className="b2" to="/login"><Icon n="user" size={19} />Log in</Link>}
      </div>
      <section className="panel rank">
        <img src={rankUrl[lvl.rank === 'Knight' ? 'N' : lvl.rank[0]]} alt="" />
        <h2>Level {lvl.n}, {lvl.rank}</h2>
        <Meter value={lvl.part} label={`${lvl.left} of ${lvl.need} points`} />
        <small>{lvl.need - lvl.left} XP to level {lvl.n + 1}</small>
      </section>
      <StreakCard />
      <section className="today">
        <div className="tile"><b><Count to={Object.keys(s.lines).length} /></b><span>lines learned</span></div>
        <div className="tile"><b><Count to={known} /></b><span>lines known by heart</span></div>
        <div className="tile"><b><Count to={Object.keys(s.puzzles.solved).length} /></b><span>puzzles solved</span></div>
        <div className="tile"><b><Count to={puzzleRating(s)} /></b><span>puzzle rating</span></div>
      </section>
      <h2>Badges</h2>
      <ul className="badges">{BADGES.map(([p, name, how, won]) => { const w = won(s); return <li key={name} className={`badge${w ? ' won' : ''}`}><img src={rankUrl[p[1]]} alt="" /><b>{name}{w && <span className="ok"><Icon n="check" size={16} /></span>}</b><small>{how}</small></li>; })}</ul>
      <h2>The last {WEEKS} weeks</h2>
      <div className="heat" role="img" aria-label={`Practised on ${cells.filter((c) => c.n).length} days in the last ${WEEKS} weeks`}>
        {cells.map((c, i) => <motion.i key={c.k} title={`${c.k}: ${c.n}`} className={c.future ? 'fut' : `h${c.n === 0 ? 0 : c.n < 4 ? 1 : c.n < 10 ? 2 : 3}`} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.floor(i / 7) * 0.02, duration: 0.2 }} />)}
      </div>
      <h2>By opening</h2>
      {rows.length ? <ul className="bars">{rows.map(({ c, p }) => <li key={c.slug}><Link to={`/opening/${c.slug}`}><b>{c.title}</b><Meter value={p.seen / p.total} /><span>{p.seen} of {p.total} learned, {p.known} known</span></Link></li>)}</ul>
        : <p className="lead">Finish a line and it shows up here. <Link to="/openings">Pick an opening</Link>.</p>}

      <h2>Settings</h2>
      <div className="settings">
        <div>
          <Pick k="theme" label="Appearance" opts={[['dark', 'Dark'], ['light', 'Light'], ['system', 'Match device']]} />
          <Pick k="board" label="Board" opts={[['green', 'Green'], ['brown', 'Brown'], ['blue', 'Blue'], ['grey', 'Grey']]} />
          <Pick k="pace" label="Piece speed" opts={[['calm', 'Calm'], ['normal', 'Normal'], ['quick', 'Quick']]} />
          <Pick k="sound" label="Sound" opts={[[true, 'On'], [false, 'Off']]} />
        </div>
        <MiniBoard fen={START} side="white" />
      </div>
      <h2>Your data</h2>
      <p className="lead">Progress is stored only in this browser. Your account does not carry it yet. Save a backup to move it to another device.</p>
      <div className="row">
        <button className="btn" onClick={save}>Save a backup</button>
        <button className="btn" onClick={() => file.current?.click()}>Restore a backup</button>
        <input ref={file} id="restore" type="file" accept="application/json,.json" hidden onChange={(e) => void load(e.target.files?.[0])} />
        {sure ? <><button className="btn bad" onClick={() => { resetData(); setSure(false); setMsg('Progress erased.'); }}>Yes, erase everything</button><button className="btn" onClick={() => setSure(false)}>Keep it</button></>
          : <button className="btn" onClick={() => setSure(true)}>Erase progress</button>}
      </div>
      {user && <div className="row">
        {leave ? <><button className="btn bad" onClick={() => void deleteAccount().then(() => setMsg('Your account is deleted.'), (e) => setMsg(sayError(e))).finally(() => setLeave(false))}>Yes, delete my account</button><button className="btn" onClick={() => setLeave(false)}>Keep it</button></>
          : <button className="btn" onClick={() => setLeave(true)}>Delete my account</button>}
      </div>}
      {msg && <p role="status" className="verdict">{msg}</p>}
      <p className="foot">Courses by TrapLine, checked with Stockfish. Opening names, game statistics and puzzles from the Lichess open database. <Link to="/privacy">Privacy</Link></p>
    </Page>
  );
}
