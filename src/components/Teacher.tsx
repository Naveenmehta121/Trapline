import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import Coach from './Coach';
import type { Face } from '../lib/coach';

/** The coach and the speech bubble above the board. A new `id` means something new is said. */
export default function Teacher({ id, face, quiet, children }: { id: string; face: Face; quiet?: boolean; children: ReactNode }) {
  const [said, setSaid] = useState('');
  const talking = !quiet && said !== id;
  useEffect(() => {
    if (quiet) return;
    const t = setTimeout(() => setSaid(id), 1700);
    return () => clearTimeout(t);
  }, [id, quiet]);
  // The board must not move, so the bubble keeps its height and long comments get smaller letters.
  const bubble = useRef<HTMLDivElement>(null), fitted = useRef('');
  const [screen, setScreen] = useState(0);
  useEffect(() => { const on = () => setScreen((n) => n + 1); addEventListener('resize', on); return () => removeEventListener('resize', on); }, []);
  useLayoutEffect(() => {
    const b = bubble.current!, text = b.firstElementChild as HTMLElement, now = screen + text.textContent!;
    if (fitted.current === now) return;
    fitted.current = now;
    for (const size of ['', 'small', 'tiny']) { b.dataset.size = size; if (text.offsetHeight <= b.clientHeight - 12) break; }
  });
  return (
    <div className="coach-row">
      <Coach face={face === 'explain' && !talking ? 'ready' : face} talking={talking} />
      <div className="bubble" ref={bubble} aria-live="polite">
        <motion.div key={id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>{children}</motion.div>
      </div>
    </div>
  );
}
