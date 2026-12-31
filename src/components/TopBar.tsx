import { Link, NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon } from './ui';
import { useUser } from '../lib/account';
import { Flame } from './Streak';
import { rankUrl } from './pieces';
import { dayStreak, dueLines, levelOf, today, useStore } from '../lib/store';

const NAV = [['/openings', 'Openings'], ['/traps', 'Traps'], ['/puzzles', 'Puzzles'], ['/sprint', 'Sprint'], ['/arena', 'Play'], ['/library', 'Library']] as const;
const TABS = [['/', 'home', 'Home'], ['/openings', 'book', 'Openings'], ['/traps', 'trap', 'Traps'], ['/puzzles', 'puzzle', 'Puzzles'], ['/progress', 'chart', 'Progress']] as const;

/** Holds the place of the real logo until the artwork arrives. */
export const LogoSlot = () => <span className="logo-slot" aria-hidden>Logo</span>;

export default function TopBar() {
  const user = useUser();
  const due = useStore((s) => dueLines(s).length), streak = useStore(dayStreak), lit = useStore((s) => !!s.days[today()]), xp = useStore((s) => s.xp), lvl = levelOf(xp);
  return (
    <>
      <header className="bar">
        <Link to="/" className="bar-brand"><LogoSlot />TrapLine</Link>
        <nav aria-label="Main">
          {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          {due > 0 && <NavLink to="/review">Review<em>{due}</em></NavLink>}
        </nav>
        <div className="bar-end">
        {!user && <Link to="/login" className="b2 bar-login">Log in</Link>}
        <Link to="/progress" className="bar-me" aria-label={`Your progress. Level ${lvl.n}, ${lvl.rank}. ${streak} days in a row.`}>
          <span className="bar-streak"><Flame lit={lit} size={24} />{streak}</span>
          <span className="bar-lvl"><span>Level {lvl.n}</span><i><motion.b initial={false} animate={{ scaleX: Math.max(0.03, lvl.part) }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} /></i></span>
          <img src={rankUrl[lvl.rank === 'Knight' ? 'N' : lvl.rank[0]]} alt="" />
        </Link>
        </div>
      </header>
      <nav className="tabbar" aria-label="Main">{TABS.map(([to, i, label]) => <NavLink key={to} to={to} end={to === '/'}><Icon n={i} />{label}</NavLink>)}</nav>
    </>
  );
}
