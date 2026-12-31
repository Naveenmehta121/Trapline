# TrapLine

A free chess opening and trap trainer. You learn every line by playing it on the board: 27 courses, 733 lines, 392 traps, plus 4320 puzzles, spaced review, a sprint and a computer opponent.

## Run it

    npm install
    npm run dev

## Host it

`npm run build` creates `dist/`, a plain static site that works on any host and in any sub-folder.

- **GitHub Pages**: Settings > Pages > Source: GitHub Actions. Every push to `main` then deploys.
- **Netlify, Vercel, Cloudflare Pages**: build command `npm run build`, output folder `dist`.

There are no accounts and no server. Progress is stored in each visitor's browser; the Progress page can back it up and restore it.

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
