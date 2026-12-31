# TrapLine

A free chess opening and trap trainer. You learn every line by playing it on the board: 27 courses, 170 lines, 90 traps, plus puzzles, spaced review, a sprint and a computer opponent.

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
    npm run puzzles        # rebuilds the puzzles (slow)
    npm test

## Mobile app

The site already installs to a phone's home screen. For the app stores, wrap `dist/` with [Capacitor](https://capacitorjs.com).

See [CREDITS.md](CREDITS.md) for the work this builds on.
