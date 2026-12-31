import { allLines, courseBySlug, courses, lineByKey, traps } from './content';

export type Meta = { title: string; description: string; hidden?: boolean };
const cut = (s: string, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,.;:]$/, '')}…`);
const FIXED: Record<string, Meta> = {
  '/': { title: 'Learn Chess Openings and Traps Free | Trapline', description: `Learn chess openings by playing them. ${courses.length} openings, ${allLines.length} lines, ${traps.length} traps and 4,480 puzzles, checked with Stockfish. Completely free, with no paid plan.` },
  '/openings': { title: `${courses.length} Chess Openings to Learn Free | Trapline`, description: `Free courses on ${courses.length} chess openings, from the Italian Game and the London System to the Sicilian and the Caro-Kann. Play each line on the board.` },
  '/traps': { title: `${traps.length} Chess Opening Traps by Pattern | Trapline`, description: `${traps.length} chess opening traps you can play on the board, sorted by pattern: forks, pins, queen traps, smothered mates and more. Completely free.` },
  '/puzzles': { title: 'Free Chess Opening Puzzles | Trapline', description: '4,480 free chess puzzles from real games, sorted by opening and matched to your level. A wrong move shows you why it fails.' },
  '/sprint': { title: 'Chess Opening Sprint: 90 Seconds | Trapline', description: 'Find the right opening move against the clock. 90 seconds, three chances, completely free.' },
  '/arena': { title: 'Practise Openings Against the Computer | Trapline', description: 'Play the computer in the opening you are learning. It follows the book first, then Stockfish takes over. Five levels, free.' },
  '/library': { title: 'Chess Opening Names and Moves | Trapline', description: 'Look up 3,865 named chess openings, see the moves on the board and practise any of them for free.' },
  '/signup': { title: 'Create a Free Account | Trapline', description: 'Sign up for Trapline. Every opening, trap and puzzle is completely free. No card and no paid plan.' },
  '/privacy': { title: 'Privacy | Trapline', description: 'What Trapline stores, where it is kept and how to delete it.' },
};
export const HIDDEN = ['/login', '/review', '/progress', '/line'];

/** The title and description of a page, for the browser tab and for search engines. */
export function metaOf(path: string): Meta | null {
  if (FIXED[path]) return FIXED[path];
  const [, kind, slug, id] = path.split('/');
  const c = courseBySlug.get(slug);
  if (kind === 'opening' && c && !id) {
    const n = c.lines.filter((l) => l.kind === 'trap').length;
    return { title: `${c.title}: ${c.lines.length} Lines and ${n} Traps, Free | Trapline`, description: cut(`${c.summary} Learn ${c.lines.length} lines and ${n} traps by playing them, free.`) };
  }
  const l = lineByKey.get(`${slug}/${id}`);
  if (kind === 'learn' && c && l) return {
    title: `${l.name}: ${c.title} ${l.kind === 'trap' ? 'Trap' : 'Line'} | Trapline`,
    description: cut(`${l.goal} ${l.sans.slice(0, 8).map((s, i) => (i % 2 ? s : `${i / 2 + 1}.${s}`)).join(' ')} Play the ${c.title} ${l.kind === 'trap' ? 'trap' : 'line'} on the board, free.`),
  };
  return null;
}
/** Every page search engines should know. */
export const publicPaths = () => [...Object.keys(FIXED), ...courses.map((c) => `/opening/${c.slug}`), ...allLines.map((l) => `/learn/${l.course}/${l.id}`)];

export const FAQ: [string, string][] = [
  ['Is Trapline completely free?', 'Yes. Every opening, trap, puzzle and game is free. There is no paid plan and we never ask for a card.'],
  ['Do I need an account?', 'You can learn your first five lines without one. After that, a free account opens the rest.'],
  ['Which chess opening should a beginner learn first?', 'With White, start with the Italian Game or the London System. With Black, the Caro-Kann is easy to learn and hard to break. One opening for each colour is enough at the start.'],
  ['Are the lines checked?', 'Yes. Stockfish has scored every line, and the replies you meet are the ones club players choose most often on Lichess.'],
  ['Does it work on a phone?', 'Yes. Open the site in your browser and add it to your home screen. After the first visit it also works offline.'],
];
