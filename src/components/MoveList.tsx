import { useEffect, useRef } from 'react';

export default function MoveList({ sans, shown, at, mistake, onPick }: { sans: string[]; shown: number; at: number; mistake?: number; onPick?: (ply: number) => void }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current, on = el?.querySelector<HTMLElement>('.on');
    if (el && on) el.scrollTo({ top: on.offsetTop - el.clientHeight / 2 + 14, behavior: 'smooth' });
  }, [at]);
  return (
    <ol className="moves" ref={ref} aria-label="Moves played">
      {sans.slice(0, shown).map((s, i) => (
        <li key={i}>
          {i % 2 === 0 && <span className="no">{i / 2 + 1}.</span>}
          <button className={`${i === at - 1 ? 'on' : ''}${i === mistake ? ' slip' : ''}`} onClick={() => onPick?.(i + 1)} disabled={!onPick}>
            {s}{i === mistake ? '?' : ''}
          </button>
        </li>
      ))}
    </ol>
  );
}
