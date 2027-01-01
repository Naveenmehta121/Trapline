import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { CoachApi, Face } from '../lib/coach';

const TONE: Partial<Record<Face, string>> = {
  good: 'good', recall: 'good', solved: 'good', book: 'good', excellent: 'good', best: 'good', great: 'good', brilliant: 'good',
  again: 'bad', slip: 'bad', careful: 'bad', lost: 'bad', miss: 'bad', mistake: 'bad', inaccuracy: 'bad', blunder: 'bad',
  learned: 'result', levelup: 'result', won: 'result', draw: 'result',
};
/** There is one coach. He waits here between lessons and puzzles, so he goes on where he was instead of starting over. */
let spare: CoachApi | null = null, draw: typeof import('../lib/coach').createCoach | undefined;

/** The coach moves from one face to the next. His drawing is in lib/coach.js and loads when he is first needed. */
export default function Coach({ face, talking = false }: { face: Face; talking?: boolean }) {
  const host = useRef<HTMLDivElement>(null), api = useRef<CoachApi | null>(null), still = useReducedMotion();
  const [ready, setReady] = useState(!!draw);
  useEffect(() => {
    if (ready) return;
    let gone = false;
    void import('../lib/coach').then((m) => { draw = m.createCoach; if (!gone) setReady(true); }, () => { /* the page works without him */ });
    return () => { gone = true; };
  }, [ready]);
  useLayoutEffect(() => {
    const box = host.current!;
    if (!ready || !draw) return;
    let c = spare;
    spare = null;
    if (c && !!c.still === !!still) box.appendChild(c.svg);
    else {
      c?.destroy();
      c = draw(box, { label: 'Coach' }).show(face);
      if (still) c.start(); // holds still when the device asks for less motion
      else c.svg.animate([{ opacity: 0 }, { opacity: 1 }], 250);
    }
    const mine = api.current = c;
    let raf = 0, seen = true, last = performance.now();
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    if (!still) {
      eye.observe(box);
      // 30 pictures a second are enough for him and leave slow phones free for the board.
      const tick = (t: number) => {
        raf = requestAnimationFrame(tick);
        if (t - last < 30) return;
        if (seen) mine.update(Math.min(0.05, (t - last) / 1000));
        last = t;
      };
      raf = requestAnimationFrame(tick);
    }
    return () => { cancelAnimationFrame(raf); eye.disconnect(); api.current = null; if (spare) mine.destroy(); else { mine.svg.remove(); spare = mine; } };
  }, [still, ready]); // eslint-disable-line
  useEffect(() => { api.current?.show(face); }, [face, ready, still]);
  useEffect(() => { if (!still) api.current?.talk(talking); }, [talking, ready, still]);
  return <div className={`coach-face tone-${TONE[face] ?? 'lesson'}`} ref={host} aria-hidden />;
}
