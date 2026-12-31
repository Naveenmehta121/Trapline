import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { Icon, Logo, Page } from './components/ui';
import { dueLines, useStore } from './lib/store';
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

function Shell() {
  const loc = useLocation();
  const due = useStore((s) => dueLines(s).length);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><Logo />TrapLine</Link>
        <nav className="main" aria-label="Main">
          {NAV.map(([to, icon, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {({ isActive }) => (<>{isActive && <motion.i layoutId="nav" className="pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<Icon n={icon} /><span>{label}</span></>)}
            </NavLink>
          ))}
        </nav>
        <nav className="more" aria-label="Practice">
          {MORE.map(([to, label]) => <NavLink key={to} to={to}>{label}{to === '/review' && due > 0 && <em>{due}</em>}</NavLink>)}
        </nav>
      </header>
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
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user"><HashRouter><Shell /></HashRouter></MotionConfig>
  </StrictMode>,
);
