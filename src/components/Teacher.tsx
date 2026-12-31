import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Knight, type Mood } from './Knight';

/** The teacher and the speech bubble above the board. A new `id` means something new is said. */
export default function Teacher({ id, mood, quiet, children }: { id: string; mood: Mood; quiet?: boolean; children: ReactNode }) {
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    if (quiet) { setTalking(false); return; }
    setTalking(true);
    const t = setTimeout(() => setTalking(false), 1500);
    return () => clearTimeout(t);
  }, [id, quiet]);
  return (
    <div className="coach-row">
      <Knight key={mood === 'happy' || mood === 'oops' ? id : 'calm'} mood={mood} talking={talking} />
      <div className="bubble" aria-live="polite">
        <motion.div key={id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>{children}</motion.div>
      </div>
    </div>
  );
}
