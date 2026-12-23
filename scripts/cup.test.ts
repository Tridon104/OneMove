import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { PUZZLES } from "../src/lib/puzzles";
import { CUP_SIZE, cupPuzzles, dailyPuzzles, orientPuzzle } from "../src/lib/schedule";
import { isWinningMove, solutionMove } from "../src/lib/rules";
import { scoreMoves, weekDates } from "../src/lib/cup";
import { CupStore, playerId } from "../src/server/cup-store";

const date = "2026-12-23";
const now = Date.parse(date + "T12:00Z");
const answers = (day = date) => cupPuzzles(day).map(p => p.solution);
const alice = playerId("alice");
const bob = playerId("bob");

test("every orientation preserves the solution, including the side to move", () => {
  for (const puzzle of PUZZLES) for (const mirror of [true, false]) for (const swap of [true, false]) {
    const p = orientPuzzle(puzzle, mirror, swap);
    assert.ok(isWinningMove(p, solutionMove(p)).ok, p.id);
  }
});

test("the cup changes daily, excludes Daily Five and accepts only legal moves or a pass", () => {
  const course = cupPuzzles(date);
  assert.deepEqual(cupPuzzles(date), course);
  assert.notDeepEqual(course, cupPuzzles("2026-12-24"));
  assert.equal(new Set([...course, ...dailyPuzzles(date)].map(p => p.id)).size, CUP_SIZE + 5);
  assert.equal(scoreMoves(date, answers()), CUP_SIZE);
  assert.equal(scoreMoves(date, ["-", ...answers().slice(1)]), CUP_SIZE - 1);
  for (const invalid of [[], {score: 8}, ["e2e2", ...answers().slice(1)], ["bad", ...answers().slice(1)]]) {
    assert.equal(scoreMoves(date, invalid), null);
  }
  assert.equal(weekDates("2027-01-03")[0], "2026-12-28");
  assert.equal(weekDates("2027-01-04")[0], "2027-01-04");
});

test("real standings, one-use player-bound attempts, server times and daily bests across a week", async t => {
  const db = createClient({ url: "file::memory:" });
  t.after(() => db.close());
  const store = await new CupStore(db).initialize();
  assert.equal((await store.table("", date)).today.total, 0);
  const a = (await store.start(alice, now))!;
  assert.equal(await store.start(alice, now + 50), null);
  assert.equal(await store.finish(bob, a.id, answers(), now + 10000), null);
  assert.equal(await store.finish(alice, a.id, answers(), now + 100), null);
  assert.deepEqual(await store.finish(alice, a.id, answers(), now + 20245), { hits: 8, ms: 20200 });
  assert.equal(await store.finish(alice, a.id, answers(), now + 21245), null);
  const b = (await store.start(bob, now))!;
  await store.finish(bob, b.id, ["-", ...answers().slice(1)], now + 5200);
  let board = await store.table(bob, date);
  assert.equal(board.today.total, 2);
  assert.equal(board.today.rows[1].mine, true);
  assert.ok(!JSON.stringify(board).includes(bob));
  const improved = (await store.start(bob, now + 30000))!;
  await store.finish(bob, improved.id, answers(), now + 41200);
  const slower = (await store.start(bob, now + 50000))!;
  await store.finish(bob, slower.id, answers(), now + 81000);
  board = await store.table(bob, date);
  assert.equal(board.today.rows[0].mine, true);
  assert.equal(board.today.rows[0].ms, 11200);
  assert.equal(board.week.rows[0].hits, 8);
  const day = now + 86400000;
  const next = (await store.start(alice, day))!;
  await store.finish(alice, next.id, answers(next.date), day + 30000);
  board = await store.table(alice, next.date);
  assert.equal(board.today.total, 1);
  assert.equal(board.week.rows[0].hits, 16);
  assert.equal(board.week.rows[0].days, 2);
  assert.equal((await store.table(bob, "2026-12-28")).week.total, 0);
});
