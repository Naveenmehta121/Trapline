export type Puzzle = { id: string; o: string; fen: string; m: string[]; lv: 1 | 2 | 3; mate: number; gain: number };
let cache: Promise<Puzzle[]> | undefined;
export const loadPuzzles = () => (cache ??= getJson<Puzzle[]>('puzzles').catch((e) => { cache = undefined; throw e; }));
let eco: Promise<[string, string, string][]> | undefined;
export const loadEco = () => (eco ??= getJson<[string, string, string][]>('eco').catch((e) => { eco = undefined; throw e; }));
async function getJson<T>(name: string): Promise<T> {
  const r = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}
