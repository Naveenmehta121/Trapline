import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import '@fontsource-variable/onest/wght.css';
import './styles.css';
import './look.css';
import TopBar from './components/TopBar';
import { Page } from './components/ui';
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
import Login from './pages/Login';

function Shell() {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <TopBar />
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
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Page className="center"><h1>This page does not exist</h1><Link className="b2 main" to="/">Go home</Link></Page>} />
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
