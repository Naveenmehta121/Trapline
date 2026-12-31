// Shapes by RhosGFX (CC0), recoloured for TrapLine. See CREDITS.md.
const files = import.meta.glob('../assets/pieces/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const pieceUrl: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.slice(-6, -4), v]));
