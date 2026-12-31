import { Component, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import '@fontsource-variable/onest/wght.css';
import './styles.css';
import './look.css';
import './coach.css';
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
import Privacy from './pages/Privacy';

const BASE = import.meta.env.BASE_URL;
// Links from the first days had a # in the address.
if (BASE !== './' && location.hash.startsWith('#/')) history.replaceState(null, '', BASE + location.hash.slice(2));

// After an update, a page that was open before may ask for a file that is gone. Load the new version, once.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - +(sessionStorage.getItem('trapline.reload') ?? 0) < 60_000) return;
    sessionStorage.setItem('trapline.reload', String(Date.now()));
  } catch { return; }
  if (!navigator.onLine) return;
  e.preventDefault();
  location.reload();
});

/** A bug on one page shows a way out, not an empty screen. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    if (!this.state.broken) return this.props.children;
    return <main className="page center"><h1>Something went wrong</h1><p className="lead">Your progress is safe.</p><button className="b2 main" onClick={() => { if (BASE === './') { location.hash = '#/'; location.reload(); } else location.href = BASE; }}>Back to the start</button></main>;
  }
}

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
          <Route path="/login" element={<Login key="in" />} />
          <Route path="/signup" element={<Login key="up" fresh />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<Page className="center"><h1>This page does not exist</h1><Link className="b2 main" to="/">Go home</Link></Page>} />
        </Routes>
      </AnimatePresence>
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user"><Safe>{BASE === './' ? <HashRouter><Shell /></HashRouter> : <BrowserRouter basename={BASE.replace(/\/$/, '')}><Shell /></BrowserRouter>}</Safe></MotionConfig>
  </StrictMode>,
);
