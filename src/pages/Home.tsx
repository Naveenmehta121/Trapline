import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import QuickPuzzle from '../components/QuickPuzzle';
import Finder from '../components/Finder';
import { LogoSlot } from '../components/TopBar';
import { MiniBoard } from '../components/Board';
import { setUrl } from '../components/pieces';
import { Icon, Page, useTitle } from '../components/ui';
import { allLines, chapters, courseBySlug, courses, lineKey, ordered, traps, type Course, type Line } from '../lib/content';
import { RANKS, dayStreak, dueLines, levelOf, statusOf, useStore, type State } from '../lib/store';
import hero from '../assets/hero.webp';

/** Short, forcing traps make the best warm-up. The pick changes once a day. */
const daily = traps.filter((l) => l.mistake !== undefined && l.sans.length - l.mistake <= 9 && (typeof l.eval === 'string' || Math.abs(l.eval) > 2.5));
const FIRST = ['italian-game', 'london-system', 'fried-liver', 'caro-kann', 'queens-gambit-declined', 'survival-kit'];
const CHIPS = ['italian-game', 'sicilian-defence', 'london-system', 'caro-kann'];

/** One block per variation, filled as its lines are learned. */
const Segments = ({ c, s }: { c: Course; s: State }) => {
  const groups = chapters(c), n = c.lines.filter((l) => statusOf(s, l) !== 'new').length;
  return <span className="segbar big" role="img" aria-label={`${n} of ${c.lines.length} lines learned`}>{groups.map((g) => <i key={g.name} style={{ flexGrow: g.lines.length, '--p': g.lines.filter((l) => statusOf(s, l) !== 'new').length / g.lines.length } as React.CSSProperties} />)}</span>;
};
const nTraps = (c: Course) => c.lines.filter((l) => l.kind === 'trap').length;
const face = (c: Course) => ordered(c)[0].moves[Math.min(7, ordered(c)[0].moves.length - 1)].after;

export default function Home() {
  useTitle('');
  const s = useStore((x) => x);
  const due = dueLines(s).length, streak = dayStreak(s), lvl = levelOf(s.xp);
  const learned = Object.keys(s.lines).length;
  const [offset, setOffset] = useState(0);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const trap: Line = daily[(day * 7 + offset) % daily.length];
  const course = courseBySlug.get(trap.course)!;
  const start = trap.moves[trap.mistake!];
  const resume = useMemo(() => courses.filter((x) => x.lines.some((l) => s.lines[lineKey(l)]) && x.lines.some((l) => statusOf(s, l) === 'new'))
    .map((c) => ({ c, l: ordered(c).find((l) => statusOf(s, l) === 'new')! })), [s]);
  const list = useMemo(() => [...resume.map((r) => r.c), ...FIRST.map((k) => courseBySlug.get(k)!), ...courses].filter((c, i, a) => a.indexOf(c) === i).slice(0, 6), [resume]);
  const more = useCallback(() => setOffset((o) => o + 1), []);
  const rise = (i: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 + 0.07 * i, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const } });
  const [top, ...rest] = list;
  const topLine = resume[0]?.c === top ? resume[0].l : ordered(top)[0];

  return (
    <Page className="v2 front">
      <header className="stagelight">
        <motion.img className="hero-img" src={hero} alt="Ivory knights on d5 and e5 checkmate the black king" initial={{ opacity: 0, scale: 1.06, x: 30 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: 1.4, ease: [0.16, 0.8, 0.2, 1] }} />
        <div className="wrap hero-text">
          <motion.h1 {...rise(0)}>{learned ? (due ? `${due} ${due === 1 ? 'line is' : 'lines are'} ready to review` : 'What will you spring today?') : 'Learn openings. Spring traps.'}</motion.h1>
          <motion.p {...rise(1)}>{learned
            ? streak > 1 ? `You have trained ${streak} days in a row. Keep it going.` : 'A few minutes a day is enough to make a line stick.'
            : 'Play every move on the board, see why it works, and know what to do when your opponent slips. Free, with no account.'}</motion.p>
          <motion.div {...rise(2)} className="hero-acts">
            {due > 0 && <Link className="b2 main xl" to="/review"><Icon n="repeat" size={20} />Review now</Link>}
            {learned > 0 && resume[0] ? <Link className={`b2 xl ${due ? 'glass' : 'main'}`} to={`/learn/${resume[0].c.slug}/${resume[0].l.id}`}><Icon n="play" size={20} />Continue the {resume[0].c.title}</Link>
              : !due && <Link className="b2 main xl" to={`/learn/italian-game/${ordered(courseBySlug.get('italian-game')!)[0].id}`}><Icon n="play" size={20} />Play your first line</Link>}
          </motion.div>
          <motion.div {...rise(3)} className="hero-find">
            <Finder />
            <p className="picks">{CHIPS.map((k) => <Link key={k} to={`/opening/${k}`}>{courseBySlug.get(k)!.title}</Link>)}</p>
          </motion.div>
        </div>
        <motion.div {...rise(6)} className="caption"><Link to="/learn/italian-game/legals-mate"><span><b>Legal’s Mate</b>White gave up the queen. This is checkmate.</span><i><Icon n="next" size={18} /></i></Link></motion.div>
      </header>

      <div className="wrap">
        <ul className="facts">
          <li><b>{courses.length}</b>openings</li><li><b>{allLines.length}</b>playable lines</li><li><b>{traps.length}</b>traps</li><li><b>4,320</b>puzzles</li>
        </ul>

        <section className="daily">
          <QuickPuzzle key={lineKey(trap)} fen={start.before} moves={trap.moves.slice(trap.mistake!).map((m) => m.uci)} side={trap.side}
            intro={(solved) => (
              <>
                <p className="kind"><Icon n="trap" size={17} />Trap of the day<span>{course.title}</span></p>
                <h2>{solved ? 'Trap sprung' : `${trap.side === 'white' ? 'Black' : 'White'} just played ${start.san}. Punish it.`}</h2>
                <p className="soft">{solved ? trap.takeaway : `You play ${trap.side === 'white' ? 'White' : 'Black'}. Make your move on the board.`}</p>
              </>
            )}
            after={<><Link className="b2 main" to={`/learn/${trap.course}/${trap.id}`}>Learn the whole line</Link><button className="b2" onClick={more}>Another trap</button></>} />
        </section>

        <section>
          <div className="title-row"><h2>{learned ? 'Your openings' : 'Good first openings'}</h2><Link to="/openings">All {courses.length} openings<Icon n="next" size={18} /></Link></div>
          <div className="shelf">
            <Link className="lead-card" to={`/learn/${top.slug}/${topLine.id}`}>
              <MiniBoard fen={face(top)} side={top.side} />
              <div>
                <h3>{top.title}</h3>
                <p>{top.summary}</p>
                <Segments c={top} s={s} />
                <p className="meta"><span>{top.lines.length} lines</span><span className="tr"><Icon n="trap" size={16} />{nTraps(top)} traps</span><span className="go-on">{learned ? 'Continue' : 'Start'}<Icon n="next" size={18} /></span></p>
              </div>
            </Link>
            <ul className="rows">{rest.map((c) => (
              <li key={c.slug}><Link to={`/opening/${c.slug}`}>
                <MiniBoard fen={face(c)} side={c.side} />
                <div><h3>{c.title}</h3><p>{c.side === 'white' ? 'Play White' : 'Play Black'}, {c.lines.length} lines, {nTraps(c)} traps</p><Segments c={c} s={s} /></div>
                <Icon n="next" size={20} />
              </Link></li>
            ))}</ul>
          </div>
        </section>
      </div>

      <section className="ranks">
        <div className="wrap">
          <div className="ranks-head"><h2>Every line you learn moves you up the board</h2><p>{learned ? `You are a ${lvl.rank}, level ${lvl.n}. ${lvl.need - lvl.left} XP to the next level.` : 'Earn XP for lines, reviews and puzzles. Start as a pawn and finish as a king.'}</p></div>
          <ol>{RANKS.map(([name, at], i) => {
            const has = lvl.n >= at && learned > 0, now = learned > 0 && lvl.rank === name;
            return <motion.li key={name} className={`${has ? 'has' : ''}${now ? ' now' : ''}`} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 160, damping: 18 }}>
              <img src={setUrl[`g${name === 'Knight' ? 'N' : name[0]}`]} alt="" /><b>{name}</b><small>{now ? 'You are here' : `Level ${at}`}</small></motion.li>;
          })}</ol>
        </div>
      </section>
      <footer className="end"><div className="wrap"><span className="bar-brand"><LogoSlot />TrapLine</span><nav aria-label="Footer"><Link to="/openings">Openings</Link><Link to="/traps">Traps</Link><Link to="/puzzles">Puzzles</Link><Link to="/library">Library</Link><Link to="/progress">Progress and settings</Link></nav><p>Free for everyone. Your progress stays in this browser.</p></div></footer>
    </Page>
  );
}
