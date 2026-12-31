# TrapLine

A free chess opening and trap trainer. You learn every line by playing it on the board: 28 courses, 765 lines, 405 traps, plus 4480 puzzles, spaced review, a sprint and a computer opponent.

## Run it

    npm install
    npm run dev

## Host it

`npm run build` creates `dist/`, a plain static site that works on any host and in any sub-folder.

- **GitHub Pages**: Settings > Pages > Source: GitHub Actions. Every push to `main` then deploys.
- **Netlify, Vercel, Cloudflare Pages**: build command `npm run build`, output folder `dist`.

There is no server of our own. Progress is stored in each visitor's browser; the Progress page can back it up and restore it. Accounts are optional, see below.

## Add or change lines

Courses are text files in `content/openings`. Copy a `== trap:` block, write the moves with `{notes}`, then:

    npm run content        # checks that every move is legal
    npm run check:engine   # checks the lines with Stockfish (needs a native stockfish)
    npm test

`chapter: Name | e4 e5 Nf3` at the top of a course groups the lines that start with those moves.

## Rebuild the data (optional)

These use the free Lichess database (https://database.lichess.org) and are only needed to refresh the content.

    npm run puzzles -- puzzles.csv                      # picks the puzzles for each opening
    BOOK=book.tsv node scripts/grow-lines.mjs drafts     # proposes new variations and traps as drafts
    BOOK=book.tsv node scripts/popularity.mjs            # how often each reply is played

`book.tsv` has one row per position: the first four FEN fields, a tab, then `move:whiteWins:draws:blackWins` separated by commas.

## Mobile app

The site already installs to a phone's home screen. For the app stores, wrap `dist/` with [Capacitor](https://capacitorjs.com).

See [CREDITS.md](CREDITS.md) for the work this builds on.

## Turn on accounts (optional)

Sign-in uses Firebase Authentication, which is free for a site like this. The site works without it.

1. Go to <https://console.firebase.google.com> and create a project. Google Analytics is not needed.
2. Open **Authentication**, press **Get started**, and switch on **Google** and **Email/Password**.
3. Under **Authentication > Settings > Authorized domains**, add the address of your site, for example `your-name.github.io`.
4. Under **Project settings > General > Your apps**, add a web app and copy `apiKey`, `authDomain`, `projectId` and `appId` into `src/firebase-config.ts`. These values are meant to be public.
5. Remove `localhost` from the authorized domains once the site is live, and set the minimum password length to 8 under **Settings > Password policy**.

Stay on the plain Firebase Authentication. The optional upgrade to Identity Platform lowers the free allowance to 3,000 users a day.

Progress still lives in the browser; accounts do not move it between devices yet.
