# OneMove

OneMove is a bilingual chess puzzle game built with Next.js, React and chess.js. Pico, the crowned penguin, guides players through 96 positions. Every puzzle takes one move. The app starts in English. Tap the flag to switch between English and Italian. Settings also lets you choose a language.

## Play

- **Daily Five** gives everyone the same five positions on a UTC date. Resume unfinished puzzles in the same browser. Retry as often as needed. Solve all five to build a streak and earn a chest.
- **Rush** ends after three misses or 40 positions. A miss shows the solution before you continue. Unassisted solves in a row build a combo.
- **Training** offers five puzzles on an undefended piece, mate in one or a knight fork. Choose White, Black or a mix.

Your pieces face you. Tap a piece and then its destination, drag it with a finger or mouse, or use the arrow keys and Enter or Space. Dots show legal moves and red rings mark captures. The first hint highlights the piece. The second draws an arrow. Hints and retries keep base XP but reset the combo and remove the first-try bonus.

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

## Checks

- `npm test` exercises the in-game move evaluator, training filters, daily saves, missions, chests and Rush scoring.
- `node scripts/check-bank.mjs` independently checks every solution, including the initial king position and immediate recaptures after a fork.
- `npm run lint` checks the source files.
