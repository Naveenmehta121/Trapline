import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { trail, PATTERNS, moveNo, type Course } from '../lib/content';
import { statusOf, useStore } from '../lib/store';
import { Icon } from './ui';

const ROW = 82, W = 260;
/** The opening drawn as a trail: every line leaves the shared path at the move where it really branches. */
export default function TrailMap({ course }: { course: Course }) {
  const state = useStore((s) => s);
  const still = useReducedMotion();
  const rows = useMemo(() => trail(course), [course]);
  const longest = Math.max(...course.lines.map((l) => l.sans.length));
  const x = (ply: number) => 14 + (ply / longest) * (W - 34);
  const y = (r: number) => r * ROW + ROW / 2;
  return (
    <div className="trail" style={{ '--row': `${ROW}px` } as React.CSSProperties}>
      <svg viewBox={`0 0 ${W} ${rows.length * ROW}`} preserveAspectRatio="none" aria-hidden>
        {rows.map(({ line, parent, at }, r) => {
          const st = statusOf(state, line);
          const from = Math.max(0, at - 0.5);
          const d = parent < 0 ? `M${x(0)} ${y(r)} H${x(line.sans.length)}`
            : `M${x(from)} ${y(parent)} V${y(r) - 14} Q${x(from)} ${y(r)} ${x(from) + 12} ${y(r)} H${x(line.sans.length)}`;
          return <motion.path key={line.id} d={d} className={`path ${st}`} vectorEffect="non-scaling-stroke"
            initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.1 + r * 0.06, ease: [0.4, 0, 0.2, 1] }} />;
        })}
      </svg>
      <ol>
        {rows.map(({ line, at, parent }, r) => {
          const st = statusOf(state, line);
          return (
            <motion.li key={line.id} initial={still ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + r * 0.05, duration: 0.25 }}>
              <span className="post">
                {r === 0 && <i className="start" style={{ left: `${(x(0) / W) * 100}%` }} />}
                {line.mistake !== undefined && <i className="slip" style={{ left: `${(x(line.mistake + 1) / W) * 100}%` }} title={`The mistake: ${moveNo(line.mistake)} ${line.sans[line.mistake]}`} />}
                <i className={`end ${line.kind} ${st}`} style={{ left: `${(x(line.sans.length) / W) * 100}%` }}>
                  {st === 'known' ? <Icon n="check" size={15} /> : line.kind === 'trap' ? <Icon n="trap" size={17} /> : null}
                </i>
              </span>
              <Link to={`/learn/${course.slug}/${line.id}${st === 'new' ? '' : '?mode=recall'}`}>
                <b>{line.name}</b>
                <small>
                  {line.kind === 'trap' ? PATTERNS[line.pattern!]?.name : 'Theory'}
                  {parent >= 0 && `, from ${moveNo(at)} ${line.sans[at]}`}
                </small>
              </Link>
              <span className={`state ${st}`}>{st === 'new' ? 'Learn' : st === 'learning' ? 'Practise' : 'Known'}</span>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
