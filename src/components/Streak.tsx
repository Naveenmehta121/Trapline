import { useId } from 'react';
import { Count, Icon } from './ui';
import { bestStreak, dayStreak, today, useStore } from '../lib/store';

/** A flame that burns once today counts, and is grey until then. */
export function Flame({ lit, size = 24 }: { lit: boolean; size?: number }) {
  const id = useId();
  return (
    <svg className={`flame${lit ? ' lit' : ''}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a36" /><stop offset="1" stopColor="#ffa02e" /></linearGradient>
        <linearGradient id={`${id}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc93d" /><stop offset="1" stopColor="#fff0b0" /></linearGradient>
      </defs>
      <path className="fo" fill={lit ? `url(#${id}o)` : 'currentColor'} d="M25.500 2.500c1.600 8.200 14 14.200 14 26.500C39.500 38.400 32.800 45.500 24 45.500S8.500 38.400 8.500 29.500c0-6.200 3.200-10.700 6.500-14.200.9 4 2.500 6 4.800 7C19 15 20.500 7.500 25.500 2.500z" />
      <path className="fi" fill={lit ? `url(#${id}i)` : 'var(--up-3)'} d="M25 21c.8 4.300 7.500 7.200 7.500 13.500 0 4.700-3.700 8-8.300 8S16 39.200 16 34.700c0-3 1.500-5.200 3.300-7 .5 1.700 1.300 2.600 2.500 3C21.500 27 22.500 23.500 25 21z" />
    </svg>
  );
}

const GOALS = [3, 7, 14, 30, 60, 100, 200, 365];
/** The streak on the profile: the flame, this week, and the next goal. */
export function StreakCard() {
  const s = useStore((x) => x), now = dayStreak(s), best = bestStreak(s), lit = !!s.days[today()];
  const goal = GOALS.find((g) => g > now) ?? now + 100;
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i); return { d, on: !!s.days[today(d)], now: today(d) === today(), later: today(d) > today() }; });
  return (
    <section className={`streak${lit ? ' lit' : ''}`} aria-label="Day streak">
      <Flame lit={lit} size={104} />
      <div className="streak-n">
        <h2><Count to={now} /> {now === 1 ? 'day' : 'days'}</h2>
        <p>{lit ? (now >= 2 ? 'You played today. The fire is burning.' : 'You played today. Come back tomorrow to grow the fire.') : now ? 'Play one line today to keep your fire alive.' : 'Play one line to light your fire.'}</p>
      </div>
      <ol className="week">
        {week.map(({ d, on, now, later }) => <li key={+d} className={`${on ? 'on' : ''}${now ? ' now' : ''}${later ? ' later' : ''}`}><i>{on && <Flame lit size={24} />}</i><span>{d.toLocaleDateString(undefined, { weekday: 'short' })}</span></li>)}
      </ol>
      <p className="streak-goals"><span><Icon n="target" size={18} />Next goal: {goal} days</span><span><Icon n="star" size={18} />Best: {best} {best === 1 ? 'day' : 'days'}</span></p>
    </section>
  );
}

/** On the result card, the first time you play on a day. */
export function StreakLine() {
  const n = useStore(dayStreak), first = useStore((s) => s.days[today()] === 1);
  if (!first) return null;
  return <p className="streak-line"><Flame lit size={34} /><span><b>{n === 1 ? 'Your fire is lit' : `${n} days in a row`}</b>{n === 1 ? 'Play again tomorrow to keep it burning.' : 'Your fire keeps burning.'}</span></p>;
}
