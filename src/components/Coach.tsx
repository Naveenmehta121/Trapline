import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type { CoachApi, Face } from '../lib/coach';

const TONE: Partial<Record<Face, string>> = {
  good: 'good', recall: 'good', solved: 'good', book: 'good', excellent: 'good', best: 'good', great: 'good', brilliant: 'good',
  again: 'bad', slip: 'bad', careful: 'bad', lost: 'bad', miss: 'bad', mistake: 'bad', inaccuracy: 'bad', blunder: 'bad',
  learned: 'result', levelup: 'result', won: 'result', draw: 'result',
};
/** The coach. He stays mounted and moves from one face to the next. His drawing is in lib/coach.js and loads when he is first needed. */
export default function Coach({ face, talking = false }: { face: Face; talking?: boolean }) {
  const host = useRef<HTMLDivElement>(null), api = useRef<CoachApi | null>(null), still = useReducedMotion();
  const now = useRef({ face, talking });
  now.current = { face, talking };
  useEffect(() => {
    let gone = false, raf = 0, seen = true;
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    void import('../lib/coach').then(({ createCoach }) => {
      if (gone || !host.current) return;
      const c = api.current = createCoach(host.current, { label: 'Coach' }).show(now.current.face);
      if (still) { c.start(); return; } // holds still when the device asks for less motion
      c.talk(now.current.talking);
      eye.observe(host.current);
      // 30 pictures a second are enough for him and leave slow phones free for the board.
      let last = performance.now();
      const tick = (t: number) => {
        raf = requestAnimationFrame(tick);
        if (t - last < 30) return;
        if (seen) c.update(Math.min(0.05, (t - last) / 1000));
        last = t;
      };
      raf = requestAnimationFrame(tick);
    }, () => { /* the lesson works without him */ });
    return () => { gone = true; cancelAnimationFrame(raf); eye.disconnect(); api.current?.destroy(); api.current = null; };
  }, [still]);
  useEffect(() => { api.current?.show(face); }, [face]);
  useEffect(() => { if (!still) api.current?.talk(talking); }, [talking, still]);
  return <div className={`coach-face tone-${TONE[face] ?? 'lesson'}`} ref={host} aria-hidden />;
}
