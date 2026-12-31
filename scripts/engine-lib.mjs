// Small UCI pool around a native Stockfish binary (set STOCKFISH=/path if it is elsewhere).
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';

const BIN = process.env.STOCKFISH ?? '/usr/games/stockfish';

class Engine {
  constructor() {
    this.p = spawn(BIN);
    this.buf = '';
    this.lines = [];
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      const parts = this.buf.split('\n');
      this.buf = parts.pop();
      for (const l of parts) this.on?.(l.trim());
    });
    this.send('uci');
    this.send('setoption name Hash value 64');
  }
  send(s) { this.p.stdin.write(s + '\n'); }
  /** Scores are centipawns from White's side; mate in n is +-(100000 - n). */
  analyse(fen, { depth = 16, multipv = 1, nodes } = {}) {
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    return new Promise((res) => {
      const byDepth = {};
      this.on = (l) => {
        const m = l.match(/^info depth (\d+) .*?(?:multipv (\d+) )?score (cp|mate) (-?\d+) (?!lowerbound|upperbound).*? pv (.*)$/);
        if (m) {
          const v = +m[4];
          const cp = m[3] === 'cp' ? v : v > 0 ? 100000 - v : -100000 - v;
          (byDepth[m[1]] ??= [])[(+m[2] || 1) - 1] = { cp: cp * sign, pv: m[5].split(' ') };
        } else if (l.startsWith('bestmove')) {
          res({ byDepth, final: (() => { const ds = Object.keys(byDepth).map(Number).sort((a, b) => b - a); return byDepth[ds.find((d) => byDepth[d].filter(Boolean).length >= Math.min(multipv, byDepth[ds.at(-1)].length)) ?? ds[0]] ?? []; })() });
        }
      };
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send(`position fen ${fen}`);
      this.send(nodes ? `go nodes ${nodes}` : `go depth ${depth}`);
    });
  }
  quit() { this.send('quit'); }
}

export async function pool(jobs, fn, size = cpus().length) {
  const out = new Array(jobs.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, async () => {
    const e = new Engine();
    while (i < jobs.length) { const k = i++; out[k] = await fn(e, jobs[k], k); }
    e.quit();
  }));
  return out;
}
