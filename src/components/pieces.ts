const load = (f: Record<string, unknown>, ext: number) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -ext), v as string]));
/** The flat set on the board, wK to bP. Drawn by art/flat.py. */
export const pieceUrl: Record<string, string> = load(import.meta.glob('../assets/pieces/*.svg', { eager: true, query: '?url', import: 'default' }), 4);
/** Solid brass pieces for ranks and badges, K to P. Rendered by art/gold.py. */
export const rankUrl: Record<string, string> = load(import.meta.glob('../assets/ranks/*.webp', { eager: true, query: '?url', import: 'default' }), 5);
