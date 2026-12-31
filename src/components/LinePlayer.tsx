import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Board from './Board';
import MoveList from './MoveList';
import { Coach, Icon } from './ui';
import { moveNo, type Line } from '../lib/content';
import { useLine, type Mode } from '../lib/useLine';

export type { Mode };
type Props = {
  line: Line; mode: Mode; head?: ReactNode;
  onFinish: (mistakes: number) => void;
  /** Shown in the coach panel once the line is complete. */
  finished: (mistakes: number, restart: () => void) => ReactNode;
};

export default function LinePlayer({ line, mode, head, onFinish, finished }: Props) {
  const g = useLine(line, mode, onFinish);
  const { ply, at, mistakes, missHere, hint, tip, auto, view, setView, setAuto, setFlip, done, mine, next, guide, them, lastTheirs, lastMine, sprung, restart, askHint } = g;
  const { moves } = line;

  return (
    <div className={`stage${ply > 0 ? ' started' : ''}${done && view === null && !auto ? ' done' : ''}`}>
      <div className="stage-board">
        <Board {...g.board} />
        <div className="track" aria-hidden>
          <motion.i animate={{ scaleX: ply / moves.length }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
          {line.mistake !== undefined && <b style={{ left: `${((line.mistake + 1) / moves.length) * 100}%` }} className={ply > line.mistake ? 'shut' : ''}><Icon n="trap" size={16} /></b>}
        </div>
      </div>
      <section className="coach">
        {head}
        <div className="say" aria-live="polite"><Coach>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={done ? 'done' : view !== null ? 'view' : mine ? `m${ply}` : 'wait'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.17 }}>
              {done ? finished(mistakes, restart) : view !== null ? (
                <>
                  <p className="them">{at === 0 ? 'Starting position' : `${moveNo(at - 1)} ${moves[at - 1].san}`}</p>
                  {at > 0 && moves[at - 1].note && <p>{moves[at - 1].note}</p>}
                  <button className="btn" onClick={() => setView(null)}>Back to the current move</button>
                </>
              ) : mine || auto ? (
                <>
                  {ply === 0 && <p className="goal">{line.goal}</p>}
                  {lastMine?.note && <p className="why mine"><b>{lastMine.san}</b> {lastMine.note}</p>}
                  {sprung && <p className="sprung"><Icon n="trap" size={20} /> {them} stepped into it</p>}
                  {lastTheirs && <p className="them"><b>{them} played {lastTheirs.san}.</b> {lastTheirs.note}</p>}
                  {lastTheirs?.pct && lastTheirs.pct < 97 && <p className="pct" style={{ '--v': `${lastTheirs.pct}%` } as React.CSSProperties}><i />{lastTheirs.pct}% of players choose this</p>}
                  {auto ? <p className="ask">Watching the line</p> : guide ? (
                    <><p className="ask">Play <kbd>{next.san}</kbd></p>{next.note && <p>{next.note}</p>}</>
                  ) : <p className="ask">{sprung ? 'Now punish it' : 'Your move'}</p>}
                </>
              ) : ply === 0 ? <p className="goal">{line.goal}</p> : <><p className="ask dim">{them} is thinking</p><p className="dots" aria-hidden><i /><i /><i /></p></>}
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>
            {tip && !done && <motion.p className="tip" key={tip + missHere} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{tip}</motion.p>}
          </AnimatePresence>
        </Coach></div>
        <MoveList sans={line.sans} shown={ply} at={at} mistake={line.mistake} onPick={(p) => setView(p >= ply ? null : p)} />
        {(!done || view !== null) && <div className="tools">
          {!guide && <button className="btn" onClick={askHint} disabled={!mine || hint >= 2}><Icon n="bulb" />Hint</button>}
          {guide && ply === 0 && !auto && <button className="btn" onClick={() => setAuto(true)}><Icon n="play" />Show me</button>}
          {auto && <button className="btn" onClick={restart}>Stop and play it myself</button>}
          <button className="btn" onClick={restart} disabled={ply === 0}><Icon n="repeat" />Restart</button>
          <button className="btn sq-btn" onClick={() => setFlip((f) => !f)} aria-label="Flip board"><Icon n="flip" /></button>
        </div>}
      </section>
    </div>
  );
}
