# ChessFive

ChessFive is a bilingual chess puzzle game built with Next.js, React and chess.js. Pico, the crowned penguin, guides players through tactical positions. Only the first move is scored. After solving, step through the continuation with the arrows. The app uses the browser language (Italian or English) until the player chooses a language. Tap the IT/EN label to switch. Settings also lets you choose a language.

## Play

- **Daily Five** gives players on the same level the same five positions on a UTC date. Resume unfinished puzzles in the same browser. Retry as often as needed. Solve all five to build a streak and earn a chest.
- **Pico Cup** gives everyone the same eight additional positions each UTC day. Each board accepts one legal move or a skip, then advances automatically. A player gets one ranked start per UTC day. Leaving uses the attempt. Enter a public username before the clock starts. Expand the explanations for wrong moves after the round and retry missed boards in training. The Play screen shows the current daily position.
- **Rush** ends after three misses or 40 positions from the previous 30 Daily Fives, in order of increasing puzzle rating. A miss costs one life. Retry the same position for practice or continue. Practice retries never affect lives, XP or score. Unassisted solves in a row build a combo.
- **Learn** includes 66 interactive lessons in six freely selectable rating bands from 0–399 to 2000+. Ratings are approximate study guides. Multi-move studies follow one curated line, with an idea, highlighted squares and animated arrows. Gold shows your next move. Blue shows attacks, defences and controlled squares after you play. Hide arrows at any time. Memory mode keeps the solution hidden until you ask for help. Each intermediate decision has an explanation. Reveal the reply when ready. Each lesson has a short question with feedback, a move list for replay and a memory mode with automatic replies. Learn offers a review the next UTC day. Recalling the full line on a due day without errors or help extends the interval to 3, 7 and then 14 days. Solved lessons and reviews are saved on this browser. The completion card shows the next review date and links to the next due lesson when reviewing.
- **Practical tests** close all 24 units with a fresh position and a total of 73 decisions. Each follows one specific plan. Hints precede move reveals. Results distinguish a perfect attempt from completion after mistakes or help, preserving the best result across synced devices. Search covers lesson objectives, unit themes and test titles in Italian and English.
- **Training** inside Learn offers five real positions from previous Daily Fives at three levels (below 1100, 1100–1699 or 1700+). Themed drills cover undefended pieces, mate in one and knight forks. Choose White, Black or a mix.

Your pieces face you. Tap a piece and then its destination, drag it with a finger or mouse, or use the arrow keys and Enter or Space. Dots show legal moves and red rings mark captures. Puzzle goals omit the moving piece and target. Wrong moves get a tactical explanation. Outside the Cup, the first hint identifies the piece. The second draws an arrow. Hints and retries keep base XP but reset the combo and remove the first-try bonus.

## Challenges and rankings

Share a Daily Five or Pico Cup result from the results screen. Friends can open the link or scan the QR on the downloadable PNG. The link encodes the UTC date, the result pattern and elapsed tenths of a second. It contains no answer moves or private identifiers. Past Daily Five dates open friendly replays. Past Cups show an expired challenge. Public links and QR codes use the address of the running game, so share them from a host your friend can reach.

From 25 December 2026 UTC, Pico Cup cycles through 90 sets of eight positions separate from Daily Five. The eight target rating bands from 800 to 2200 award 8, 10, 12, 14, 16, 18, 20 and 22 points (120 total). The server checks every move and ranks by points, then elapsed time. Each historical solve is worth 15 points in mixed weekly or monthly standings, preserving a perfect round’s value. The original boards and scoring remain in use for earlier dates. The weekly board adds each day's official result starting Monday UTC. The rankings show the first ten players plus your own position and neighbours. Each improvement earns half the additional points as XP. Score at least 4/8 on three days of a week to earn 120 XP and the Triple Crown badge. A perfect run earns Perfect Eight.

Only server-validated scores appear in rankings. Empty periods display an invitation to play.

**Friends** offers asynchronous ChessFive Duels. More first tries wins, with elapsed time as a tiebreaker for timed links. The clock runs from start through the last solve, including pauses. Old untimed links still work. Results are friendly, client-reported challenges. The receiving browser stores its latest 30 comparisons. Send your score back to show the other player. Rematches are training rounds. The archive covers today and the previous 30 UTC dates, supports date and theme searches, and records completed practice separately.

Each participant can join one private weekly Cup group with a shared random code. Anyone with the code can join. The server stores hashed codes and membership until departure or replacement. Leaving removes the player from the group standings. Groups filter official public results. New groups have a name, and creation and departure require explicit confirmation. Monthly standings reset on the first UTC day, and weekly divisions advance every 120 points up to Grandmaster at 720. Percentiles appear from 30 ranked players.

## Learning and progression

Tap the level on Play or Profile for all 24 ChessFive ranks. XP determines these ranks independently of competitive Cup standings.

Daily Five rotates through 90 sets of five distinct game positions, ordered by puzzle rating. The rating is for the full Lichess puzzle, so it only approximates the difficulty of finding the first move. Base XP is the rating divided by 50 and rounded, with the usual clean solve and combo bonuses. New links use #tactics. Older #five, #daily and #duel links and in-progress daily saves keep their original course.

The rated banks use the [Lichess puzzle database](https://database.lichess.org/#puzzles) (December 2026, CC0). Each row stores the Lichess puzzle ID, the position after the opponent’s move, rating, motif, last move, solution line and example defences. Each defence pairs a legal alternative with one Stockfish reply in UCI notation. The ID can be appended to https://lichess.org/training/ to review the source. Positions had at least 400 plays, popularity of at least 92 and rating deviation at most 85. Stockfish 15.1 checked the first move against the runner-up at 230,000 nodes or more with MultiPV 2. Shorter searches supply possible replies for mistakes. All data is bundled for offline use.

Review later defers a board. Review lessons use the actual daily position for mistakes, hints and deferred moves. The chest and streak require all five solves. A guided recovery pays base XP once and preserves the original first-try result.

Three daily quests grant XP when claimed. The daily chest gives 50 XP and a new board or title while cosmetics remain. After collecting them all, the second reward is a streak freeze or bonus XP. Badges reflect play achievements. Select one under Awards to feature it on your profile.

Smart Training picks ten positions using first-try accuracy, due reviews and colour preferences. Reviews include earlier Daily Five and Pico Cup positions. Today’s rated boards stay out of Smart Training and Rush. Mistakes become due the next day. Clean solves double the review interval up to 28 days. Daily, Rush, training and Duel checkpoints resume on the same UTC day. The last solved puzzle is already counted. Level boards unlock automatically, including on old saves. Complete five Daily Fives in a month to unlock a trophy and a scarf.

Progress, language, sound and motion preferences stay in local storage under `one-move-progress-v1`. Email sign-in and reminders are optional. See LAUNCH.md for server prerequisites. Settings supports JSON export and local reset, and can delete the Cup identity associated with the current browser cookie. The Basics tutorial teaches movement and capture without XP. The game also respects the operating system's reduced-motion preference.

## Development

Use Node.js 22 or 24 and npm. The typefaces are bundled locally.

```bash
npm ci
npm run dev
```

Open the local URL printed by Next.js. For a production build, run `npm run build` followed by `npm start`.

## Leaderboard storage

Run the Next.js server for the live leaderboard. With a single persistent Node server the default is a local SQLite database named `onemove-cup.db` in the working directory. Keep that file and its journal on a persistent volume outside publicly served directories. The schema is created automatically. For a different location set `TURSO_DATABASE_URL` to a file URL on the volume.

Multiple replicas and serverless hosts need a shared database. Set `TURSO_DATABASE_URL` to the libSQL database URL and `TURSO_AUTH_TOKEN` to its write token in the server's environment. Keep both out of the browser and version control. Restart the server after configuring it. Ranked play requires a connection. Daily Five and lessons remain available offline after caching. Check `GET /api/cup` on the running host for a JSON response with the date and the standings.

The online badge is hidden by default and sends no presence requests. Set `NEXT_PUBLIC_LIVE_PRESENCE=true` before building to estimate active browsers, including your own. Visible tabs send a heartbeat to `POST /api/presence` every 45 seconds. A separate two-minute HTTP-only cookie groups tabs. The database stores only the hashed temporary identifier and last heartbeat time, pruning expired rows on the next heartbeat. The badge hides if storage is unavailable.

Ranked play sets an HTTP-only browser cookie to recognise returning players. The server stores a hashed player identifier, stores the selected username with the player hash and uses generated names for legacy scores, issues one-use attempt IDs and checks the submitted moves and elapsed time. Only positive scores appear. An attempt expires after an hour. Starting another attempt clears expired attempts and scores older than 31 days. Clearing the browser cookie creates a new leaderboard identity. These pseudonymous rankings are for casual competition. They cannot rule out automated play or multiple browser identities.

## Checks

The release marker `Beta 1.3.44` is shown in Information and in `GET /api/version` (no-store). Verify it on the deployed host after publishing; a Git commit alone does not prove a successful deployment.

- `npm test` exercises the in-game move evaluator, training filters, daily saves, missions, chests, Rush scoring, Cup variants, ranking, reward limits and share links.
- `node scripts/check-bank.mjs` independently checks every solution, including the initial king position and immediate recaptures after a fork.
- With python-chess installed, `python3 scripts/verify-tactics.py` independently validates the rated Daily and Cup banks, including the legal replies to alternative moves and promotion suffixes.
- `npm run lint` checks the source files.
- `node scripts/ux-smoke.mjs` runs Chromium against a running **test** server after installing Playwright and its Chromium browser; it checks 320, 360, 390 and 500 px plus desktop. It creates and leaves a temporary group on the test database. Set `TEST_BASE_URL` to a test host only, never production.

## Installation and metrics

Serve the production build over HTTPS at the origin root. The web manifest and service worker enable standalone installation and offline practice after an online visit completes. Cache only the public page, icons, manifest and hashed static assets. Increment the shell cache version when changing its contents. Group operations and ranked attempts need a network connection.

Analytics are off by default. Settings can opt a browser in or out. The client sends fixed events, cohort date and an allowlisted campaign bucket without cookies or a referrer. The database holds aggregate counts only. Query `SELECT day,event,total FROM daily_metric ORDER BY day DESC,event` on the server. Compare dailyDone with daily and share with active. D1, D7 and D30 count returning opted-in browsers on that exact UTC day after joining. Divide by joined from the corresponding earlier date. Fast counts first starts under ten seconds since navigation. Counts are approximate because the browser deduplicates locally, offline events are dropped, consent can change and the endpoint cannot verify human activity. Web server access logs are separate.

### Learn position audit

The final unit in each rating band uses two guided positions and one independent test from the Lichess puzzle database (CC0, https://database.lichess.org/#puzzles). The lesson source links and practical comments identify the original positions. Instruction, decision prompts and questions are bilingual. Existing lesson IDs and unit numbers are preserved.

In the December 2026 audit, all 66 guides and 24 tests were replayed with chess.js and python-chess. Stockfish 15.1 (classical evaluation, depth 11) screened both sides. Each of the 18 additions was also checked at depth 13. Guided variations teach a plan against a specific reply. They do not assert that every move is uniquely optimal. The test suite checks the legality of starting positions and replies, the side to move, checkmates, explanations, questions and the endgame regressions.
