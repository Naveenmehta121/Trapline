<p align="center"><img src="art/logo/trapline.png" alt="Trapline" width="260"></p>

# Trapline

**Learn chess openings and their traps by playing them on the board. Completely free, in the browser.**

### [Play now: naveenmehta121.github.io/Trapline](https://naveenmehta121.github.io/Trapline/)

![The Trapline home page](docs/images/home.jpg)

| 28 openings | 765 lines | 405 traps | 4,480 puzzles |
|---|---|---|---|

## What you can do

- **Learn lines by playing them.** You make every move yourself, and the teacher above the board says why it is played.
- **Spring traps.** Each trap shows the mistake people make and how to punish it.
- **See why a move is wrong.** Arrows show your move and the reply that beats it. Then you start again from move one.
- **Remember what you learned.** Lines come back for review just before you would forget them.
- **Solve puzzles** from real games, sorted by opening and matched to your rating.
- **Race the clock** in a 90-second sprint, or **play the computer** in the opening you are learning.
- **Keep a streak.** One line or puzzle a day keeps the flame burning. XP, levels and badges mark your progress.
- **Use it offline.** After the first visit it works without a connection and can be installed like an app.

| A wrong move, explained | An opening course |
|---|---|
| ![Arrows show why a move is wrong](docs/images/wrong-move.jpg) | ![The Jobava London course](docs/images/opening.jpg) |

New here? Read the [player guide](docs/GUIDE.md).

## The openings

<details open>
<summary><b>For White (15)</b></summary>

| Opening | Level | Lines | Traps |
|---|---|---|---|
| Beat the Caro-Kann | Beginner | 28 | 16 |
| Beat the Dutch | Beginner | 25 | 13 |
| Danish Gambit | Beginner | 27 | 15 |
| Fried Liver & Two Knights | Beginner | 26 | 14 |
| Italian Game | Beginner | 28 | 17 |
| Jobava London | Beginner | 33 | 14 |
| London System | Beginner | 27 | 15 |
| Queen's Gambit | Beginner | 28 | 15 |
| Scotch Game & Gambit | Beginner | 27 | 15 |
| Smith-Morra Gambit | Beginner | 27 | 16 |
| Vienna Game & Gambit | Beginner | 29 | 16 |
| Beat the French | Intermediate | 26 | 13 |
| Evans Gambit | Intermediate | 26 | 13 |
| King's Gambit | Intermediate | 28 | 15 |
| Ruy Lopez | Intermediate | 29 | 16 |

</details>

<details>
<summary><b>For Black (13)</b></summary>

| Opening | Level | Lines | Traps |
|---|---|---|---|
| Budapest Gambit | Beginner | 26 | 13 |
| Caro-Kann Defence | Beginner | 26 | 12 |
| Englund Gambit | Beginner | 28 | 15 |
| Italian for Black | Beginner | 29 | 16 |
| Queen's Gambit Declined | Beginner | 27 | 14 |
| Scandinavian Defence | Beginner | 26 | 14 |
| Stafford Gambit | Beginner | 28 | 15 |
| Survival Kit for Black | Beginner | 28 | 15 |
| Albin Countergambit | Intermediate | 25 | 12 |
| French Defence | Intermediate | 27 | 14 |
| King's Indian Defence | Intermediate | 27 | 14 |
| Sicilian Defence | Intermediate | 27 | 14 |
| Spanish for Black | Intermediate | 27 | 14 |

</details>

The replies you meet are the ones club players choose most, counted from Lichess games. Stockfish has checked every line. Where an opening is risky with best play, the course says so.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/Naveenmehta121/Trapline.git
cd Trapline
npm install
npm run dev
```

`npm test` runs the checks and `npm run build` creates the finished site in `dist/`.

To add lines, host your own copy or switch on accounts, read the [developer guide](docs/DEVELOPMENT.md).

## Privacy

There is no paid plan, no ads and no tracking. Progress stays in your browser. The first five lines need no account. After that a free account opens the rest. It stores only a name and an email address, through Google Firebase. An account does not carry progress to another device yet.

## Built with

React, TypeScript and Vite. chess.js knows the rules, Stockfish finds the best replies and ts-fsrs plans the reviews. The puzzles, opening names and game statistics come from the open databases of Lichess. See [CREDITS.md](CREDITS.md) for sources and licences.

## Feedback

Found a mistake in a line, or miss an opening? [Open an issue](https://github.com/Naveenmehta121/Trapline/issues) and name the opening and the move.
