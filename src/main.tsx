import { StrictMode, useEffect, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource-variable/onest/wght.css';
import './styles.css';
import './look.css';
import { Look } from './lib/look';
import TopBar from './components/TopBar';
import { Icon, Logo, Page } from './components/ui';
import { dayStreak, dueLines, levelOf, useStore } from './lib/store';
import Home from './pages/Home';
import Openings, { Opening } from './pages/Openings';
import Learn, { FreeLine } from './pages/Learn';
import Review from './pages/Review';
import Traps from './pages/Traps';
import Puzzles from './pages/Puzzles';
import Sprint from './pages/Sprint';
import Arena from './pages/Arena';
import Library from './pages/Library';
import Progress from './pages/Progress';

const NAV = [
  ['/', 'home', 'Home'], ['/openings', 'book', 'Openings'], ['/traps', 'trap', 'Traps'], ['/puzzles', 'puzzle', 'Puzzles'], ['/progress', 'chart', 'Progress'],
] as const;
const MORE = [['/review', 'Review'], ['/sprint', 'Sprint'], ['/arena', 'Play'], ['/library', 'Library']] as const;
const Ring = ({ v }: { v: number }) => <svg viewBox="0 0 26 26" fill="none" strokeWidth="2.6" aria-hidden><circle cx="13" cy="13" r="11.300" stroke="var(--rule-2)" /><motion.circle cx="13" cy="13" r="11.300" stroke="var(--gold)" strokeLinecap="round" initial={false} animate={{ pathLength: Math.max(0.02, v) }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} /></svg>;

function Shell() {
  const loc = useLocation();
  const due = useStore((s) => dueLines(s).length);
  const streak = useStore(dayStreak), xp = useStore((s) => s.xp), lvl = levelOf(xp);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  const look = loc.pathname === '/' || loc.pathname.startsWith('/learn/');
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-look', look); }, [look]);
  return (
    <Look.Provider value={look}>
      {look ? <TopBar /> : <header className="top">
        <Link to="/" className="brand"><Logo />TrapLine</Link>
        <nav className="main" aria-label="Main">
          {NAV.map(([to, icon, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {({ isActive }) => (<>{isActive && <motion.i layoutId="nav" className="pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<Icon n={icon} /><span>{label}</span></>)}
            </NavLink>
          ))}
        </nav>
        <nav className="more" aria-label="Practice">
          {MORE.map(([to, label]) => <NavLink key={to} to={to} className={to === '/library' ? 'wide' : ''}>{label}{to === '/review' && due > 0 && <em>{due}</em>}</NavLink>)}
        </nav>
        <div className="stats">
          <Link to="/progress" className={`flame${streak ? ' lit' : ''}`} aria-label={`${streak} days in a row`}><Icon n="flame" />{streak}</Link>
          <Link to="/progress" aria-label={`Level ${lvl.n}, ${lvl.rank}`}><span className="lvl"><Ring v={lvl.part} />{lvl.n}</span>{xp} XP</Link>
        </div>
      </header>}
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={loc} key={loc.pathname}>
          <Route path="/" element={<Home />} />
          <Route path="/openings" element={<Openings />} />
          <Route path="/opening/:slug" element={<Opening />} />
          <Route path="/learn/:slug/:id" element={<Learn />} />
          <Route path="/line" element={<FreeLine />} />
          <Route path="/review" element={<Review />} />
          <Route path="/traps" element={<Traps />} />
          <Route path="/puzzles" element={<Puzzles />} />
          <Route path="/sprint" element={<Sprint />} />
          <Route path="/arena" element={<Arena />} />
          <Route path="/library" element={<Library />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<Page className="center"><h1>This page does not exist</h1><Link className="btn go" to="/">Go home</Link></Page>} />
        </Routes>
      </AnimatePresence>
    </Look.Provider>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user"><HashRouter><Shell /></HashRouter></MotionConfig>
  </StrictMode>,
);
