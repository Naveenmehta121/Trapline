# Developer guide

Trapline is a static site. There is no server of our own: lines, puzzles and Stockfish run in the visitor's browser. Only the optional login talks to another service, Firebase Authentication.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Builds the course data and starts a local site |
| `npm test` | Checks the content, the saved progress, the board and the move explanations |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the finished build |
| `npm run content` | Turns the course texts into data and checks that every move is legal |
| `npm run check:engine` | Scores the lines with Stockfish. Needs a native Stockfish at `/usr/games/stockfish` or in `STOCKFISH` |

## Where things are

| Folder | Contents |
|---|---|
| `content/openings` | The courses, one text file each |
| `content/evals.json`, `content/popularity.json` | Engine scores and how often each reply is played |
| `src/pages` | One file per page |
| `src/components` | The board, the lesson, the puzzle, the coach (`Coach.tsx`, `Teacher.tsx`; his faces are in `src/lib/coach.js`), the streak and the controls |
| `src/lib` | Progress (`store.ts`), a line in play (`useLine.ts`), Stockfish (`engine.ts`), the reasons after a wrong move (`why.ts`), accounts (`account.ts`) |
| `public/data` | Puzzles and opening names |
| `public/engine` | Stockfish for the browser |
| `scripts` | Tools that build and check the content |
| `art` | Code that draws the pieces and pictures |

`src/data/courses.json` is made by `npm run content`. Edit the text files, not this file.

## Add or change lines

A course starts with its details, followed by its lines:

```
title: Jobava London
side: white
level: Beginner
chapter: The counter ...c5 | d4 d5 Nc3 Nf6 Bf4 c5

== trap: The knight runs to h5 #loose-piece
goal: Open the road of your queen and win the h5 knight.
1. d4 d5 2. Nc3 Nf6 3. Bf4 Nh5 {Black hunts the bishop.} 4. Be5 ...
takeaway: A knight on h5 with nobody behind it is a target.
```

- A line is `theory` or `trap`. A trap also needs a `#pattern`. The patterns are listed under `PATTERNS` in `src/lib/content.ts`.
- Text in `{ }` is the note for the move before it. Lines that share a position share the note.
- Every line ends on the learner's own move.
- `chapter: Name | moves` groups the lines that start with those moves.

Then run:

```bash
npm run content
npm run check:engine -- jobava-london
npm test
```

A new course file also needs its name in `ORDER` in `src/lib/content.ts`, and an entry in `scripts/import-puzzles.mjs` to get puzzles.

## Refresh the data

These steps use the free [Lichess database](https://database.lichess.org). They are only needed to update the content.

```bash
npm run puzzles -- puzzles.csv                     # chooses the puzzles for each opening
BOOK=book.tsv node scripts/grow-lines.mjs drafts   # proposes new lines as drafts
BOOK=book.tsv node scripts/popularity.mjs          # counts how often each reply is played
```

`book.tsv` has one row per position: the first four FEN fields, a tab, then `move:whiteWins:draws:blackWins` separated by commas.

## Put it online

The site works on any static host. Set its address first, see [Search engines](#search-engines).

**GitHub Pages**

1. Under **Settings > Pages**, set the source to **GitHub Actions**.
2. The workflow in `.github/workflows` tests, builds and deploys on every push to `main`.
3. GitHub only accepts deploys from branches allowed under **Settings > Environments > github-pages**. If `main` is not the default branch, add it there. A deploy can also be started by hand under **Actions > Deploy > Run workflow**.

**Netlify, Vercel or Cloudflare Pages:** build command `npm run build`, output folder `dist`.

## Search engines

The build writes a real page for every opening and line, with its own title, description and text, plus `sitemap.xml` and `share.jpg` for link previews. Titles and descriptions are in `src/lib/seo.ts`, and the pages are made in `scripts/pages.ts`.

The address of the live site is in `src/lib/site.ts`. A copy on another address sets it when it builds: `SITE_URL=https://example.com/ npm run build`. On a host other than GitHub Pages, serve `404.html` for unknown addresses.

To appear in Google sooner, add the site in [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`.

## Accounts

Guests can learn `FREE_LINES` lines before the sign-up (`src/lib/site.ts`). Without Firebase settings there is no limit.

Login uses Firebase Authentication. Without its settings the site still works and login stays off. A copy of this project needs its own Firebase project:

1. Create a project at <https://console.firebase.google.com>.
2. Under **Authentication**, switch on **Google** and **Email/Password**.
3. Under **Authentication > Settings > Authorized domains**, add the address of your site.
4. Under **Project settings > Your apps**, add a web app and copy `apiKey`, `authDomain`, `projectId` and `appId` into `src/firebase-config.ts`. These values are public by design.
5. Once the site is live, remove `localhost` from the authorized domains and set a minimum password length of 8.

Stay on the plain Firebase Authentication. The optional upgrade to Identity Platform lowers the free allowance to 3,000 users a day.

## Security

The build adds a Content Security Policy to `index.html` (see `vite.config.ts`). The browser then only runs the site's own code and only talks to the site and Firebase. If you add another service, allow its address there.

## Mobile app

The site can already be installed from the browser. For the app stores, build with `SITE_URL=./` and wrap `dist/` with [Capacitor](https://capacitorjs.com).
