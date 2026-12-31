// Shapes by RhosGFX (CC0), recoloured for TrapLine. See CREDITS.md.
const files = import.meta.glob('../assets/pieces/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const pieceUrl: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.slice(-6, -4), v]));

// TrapLine's own set, modelled and rendered for this app. See CREDITS.md.
const pick = (f: Record<string, string>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k.replace(/^.*\/(.+)\.webp$/, '$1'), v]));
/** wK … bP for the board, gP … gK in solid brass for ranks. */
export const setUrl: Record<string, string> = pick(import.meta.glob('../assets/set/??.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
