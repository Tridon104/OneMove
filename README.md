# OneMove

OneMove is a bilingual chess puzzle game built with Next.js, React and chess.js. Pico, the crowned penguin, guides players through 96 positions. Every puzzle takes one move. The app starts in English. Tap the flag to switch between English and Italian. Settings also lets you choose a language.

## Play

- **Daily Five** gives everyone the same five positions on a UTC date. Resume unfinished puzzles in the same browser. Retry as often as needed. Solve all five to build a streak and earn a chest.
- **Pico Cup** gives everyone the same eight additional positions each UTC day. Each board accepts one legal move or a skip, then advances automatically. Both ranked and private rounds let you replay, compare against your best or a friend, and practise just the missed positions.
- **Rush** ends after three misses or 40 positions. A miss shows the solution before you continue. Unassisted solves in a row build a combo.
- **Training** offers five puzzles on an undefended piece, mate in one or a knight fork. Choose White, Black or a mix.

Your pieces face you. Tap a piece and then its destination, drag it with a finger or mouse, or use the arrow keys and Enter or Space. Dots show legal moves and red rings mark captures. Outside the Cup, the first hint highlights the piece. The second draws an arrow. Hints and retries keep base XP but reset the combo and remove the first-try bonus.

## Challenges and rankings

Share a Daily Five or Pico Cup result from the results screen. Friends can open the link or scan the QR on the downloadable PNG. The link encodes the UTC date, the result pattern and, for Cup rounds, elapsed tenths of a second. It contains no answer moves or private identifiers. A past date opens a friendly replay. Public links and QR codes use the address of the running game, so share them from a host your friend can reach.

In the Cup, the highest number of solves wins. Elapsed time breaks ties. The weekly board adds the best ranked result from each day starting Monday UTC. The rankings show the first ten players plus your own position and neighbours. Play privately to keep the result in your browser and still earn rewards. Each improvement is worth 5 XP per additional solve. Score at least 4/8 on three days of a week to earn 120 XP and the Triple Crown badge. A perfect run earns Perfect Eight.

## Progress

Three daily quests grant XP when claimed. The daily chest gives 50 XP and a new board or title while cosmetics remain. After collecting them all, the second reward is a streak freeze or bonus XP. Badges reflect play achievements. Select one under Awards to feature it on your profile.

Progress, language, sound and motion preferences stay in local storage under `one-move-progress-v1`. There is no account or purchase flow. The game also respects the operating system's reduced-motion preference.

## Development

Use Node.js 22 or 24 and npm. The typefaces are bundled locally.

```bash
npm ci
npm run dev
```

Open the local URL printed by Next.js. For a production build, run `npm run build` followed by `npm start`.

## Leaderboard storage

Run the Next.js server for the live leaderboard. With a single persistent Node server the default is a local SQLite database named `onemove-cup.db` in the working directory. Keep that file and its journal on a persistent volume outside publicly served directories. The schema is created automatically. For a different location set `TURSO_DATABASE_URL` to a file URL on the volume.

Multiple replicas and serverless hosts need a shared database. Set `TURSO_DATABASE_URL` to the libSQL database URL and `TURSO_AUTH_TOKEN` to its write token in the server's environment. Keep both out of the browser and version control. Restart the server after configuring it. The game falls back to private play if the leaderboard is unavailable. Check `GET /api/cup` on the running host for a JSON response with the date and both tables.

Ranked play sets an HTTP-only browser cookie to recognise returning players. The server stores a hashed player identifier, uses an automatic nickname, issues one-use attempt IDs and checks the submitted moves and elapsed time. Only positive scores appear. An attempt expires after an hour. Starting another attempt clears expired attempts and scores older than 31 days. Clearing the browser cookie creates a new leaderboard identity. These anonymous rankings are for casual competition. They cannot rule out automated play or multiple browser identities.

## Checks

- `npm test` exercises the in-game move evaluator, training filters, daily saves, missions, chests, Rush scoring, Cup variants, ranking, reward limits and share links.
- `node scripts/check-bank.mjs` independently checks every solution, including the initial king position and immediate recaptures after a fork.
- `npm run lint` checks the source files.
