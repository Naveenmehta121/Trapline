// Talks UCI to the Stockfish worker in public/engine. Loaded only when a page needs an opponent.
export type Strength = 1 | 2 | 3 | 4 | 5;
export const STRENGTHS: Record<Strength, { name: string; skill: number; depth: number; ms: number }> = {
  1: { name: 'Beginner', skill: 0, depth: 1, ms: 50 },
  2: { name: 'Casual', skill: 3, depth: 3, ms: 100 },
  3: { name: 'Club', skill: 8, depth: 6, ms: 250 },
  4: { name: 'Strong', skill: 14, depth: 10, ms: 500 },
  5: { name: 'Merciless', skill: 20, depth: 16, ms: 1200 },
};

/** `cp` and `mate` are for the side to move. `mate` is 0 when that side is already mated, negative when it is being mated. */
export type Study = { cp: number; mate: number | null; pv: string[] };

export class Engine {
  private w: Worker;
  private listeners = new Set<(l: string) => void>();
  private queue: Promise<unknown>;
  constructor() {
    this.w = new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`);
    this.w.onmessage = (e) => this.listeners.forEach((f) => f(String(e.data)));
    this.queue = this.ask('uci', 'uciok', 20000);
    this.queue.catch(() => {});
  }
  private ask(cmd: string, until: string, timeout = 15000) {
    return new Promise<string[]>((res, rej) => {
      const out: string[] = [];
      const done = (f: () => void) => { clearTimeout(t); this.listeners.delete(on); this.w.removeEventListener('error', err); f(); };
      const on = (l: string) => { out.push(l); if (l.startsWith(until)) done(() => res(out)); };
      const err = () => done(() => rej(new Error('engine failed to load')));
      const t = setTimeout(err, timeout);
      this.listeners.add(on);
      this.w.addEventListener('error', err);
      cmd.split('\n').forEach((c) => this.w.postMessage(c));
    });
  }
  /** Best move in UCI, and the score in centipawns for the side to move. */
  go(fen: string, s: Strength): Promise<{ move: string; cp: number }> {
    const { skill, depth, ms } = STRENGTHS[s];
    const job = this.queue.then(async () => {
      const out = await this.ask(`setoption name Skill Level value ${skill}\nposition fen ${fen}\ngo depth ${depth} movetime ${ms}`, 'bestmove');
      let cp = 0;
      for (const l of out) {
        const m = l.match(/score (cp|mate) (-?\d+)/);
        if (m) cp = m[1] === 'cp' ? +m[2] : Math.sign(+m[2] || -1) * 10000;
      }
      return { move: out.at(-1)!.split(' ')[1], cp };
    });
    this.queue = job.catch(() => {});
    return job;
  }
  /** Full strength look at a position, with the line the engine expects. */
  study(fen: string, ms = 600): Promise<Study> {
    const job = this.queue.then(async () => {
      const out = await this.ask(`setoption name Skill Level value 20\nposition fen ${fen}\ngo depth 16 movetime ${ms}`, 'bestmove');
      const last = out.filter((l) => / score (cp|mate) /.test(l) && !/(upper|lower)bound/.test(l)).at(-1) ?? '';
      const [, kind, n] = last.match(/score (cp|mate) (-?\d+)/) ?? [, 'cp', '0'];
      const mate = kind === 'mate' ? +n! : null;
      return { mate, cp: mate === null ? +n! : mate > 0 ? 10000 : -10000, pv: last.match(/ pv (.+)$/)?.[1].trim().split(' ') ?? [] };
    });
    this.queue = job.catch(() => {});
    return job;
  }
  quit() { this.w.terminate(); this.listeners.clear(); }
}
