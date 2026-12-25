import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { PUZZLES } from "../src/lib/puzzles";
import { CUP_SIZE, cupPuzzles, dailyPuzzles, orientPuzzle } from "../src/lib/schedule";
import { isWinningMove, solutionMove } from "../src/lib/rules";
import { exampleRankings, scoreMoves, weekDates } from "../src/lib/cup";
import { CupStore, playerId } from "../src/server/cup-store";
import { defaultProgress, recordCup, cupCrowns } from "../src/lib/progress";
import { challengeText, inviteCode, readInvite } from "../src/lib/challenge";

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
  assert.equal(scoreMoves(date, answers())?.hits, CUP_SIZE);
  assert.equal(scoreMoves(date, ["-", ...answers().slice(1)])?.hits, CUP_SIZE - 1);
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
  assert.equal(await store.start(bob,now+30000),null);
  await store.join(bob,"private",date);
  board = await store.table(bob,date);
  assert.equal(board.played,true);
  assert.equal(board.friends?.total,1);
  assert.equal(board.season.total,2);
  assert.equal(board.today.rows[1].hits,7);
  await store.join(alice,"private",date);
  assert.equal((await store.table(bob,date)).friends?.total,2);
  assert.equal((await store.table(alice,"2027-01-01")).season.total,0);
  const day = now + 86400000;
  const next = (await store.start(alice, day))!;
  await store.finish(alice, next.id, answers(next.date), day + 30000);
  board = await store.table(alice, next.date);
  assert.equal(board.today.total, 1);
  assert.equal(board.week.rows[0].hits, 16);
  assert.equal(board.week.rows[0].days, 2);
  assert.equal((await store.table(bob, "2026-12-28")).week.total, 0);
});


test("the weekly crown counts distinct days, pays once and works for private players", () => {
  const progress = defaultProgress();
  const result = { hits: 4, ms: 28000, marks: [true,true,true,true,false,false,false,false] };
  assert.equal(recordCup(progress,date,result).xp, 20);
  assert.equal(recordCup(progress,date,{ ...result, ms: 18000 }).xp, 0);
  assert.equal(recordCup(progress,date,result).improved, false);
  assert.equal(progress.cup[date].ms, 18000);
  assert.equal(cupCrowns(progress,date), 1);
  recordCup(progress,"2026-12-24",result);
  const third = recordCup(progress,"2026-12-25",result);
  assert.deepEqual(third.badges, ["cup-week"]);
  assert.equal(third.xp,120 + (8 + 10 + 12 + 14) / 2);
  assert.equal(recordCup(progress,"2026-12-25",result).xp, 0);
  assert.equal(cupCrowns(progress,"2026-12-28"), 0);
  assert.deepEqual(recordCup(progress,date,{hits:8,ms:42000,marks:Array(8).fill(true)}).badges, ["cup-eight"]);
});


test("share targets reproduce a course and split times without exposing moves", () => {
  const round = { hits: 5, ms: 27400, marks: [true,false,true,false,true,true,true,false] };
  const cup = { kind: "cup" as const, date, round };
  const daily = { kind: "daily" as const, date, round: { hits: 5, ms: 0, marks: Array(5).fill(true) } };
  for (const invite of [cup, daily]) {
    const code = inviteCode(invite);
    assert.deepEqual(readInvite(code, date), invite);
    assert.deepEqual(readInvite(code, "2026-12-24"), invite);
    assert.equal(readInvite(code, "2026-12-22"), null);
    assert.ok(challengeText(invite, "it", "https://example.test/").includes("https://example.test/" + code));
  }
  for (const bad of ["#cup=20260230.11111111.150", "#cup=20261223.11111111.1", "#daily=20261223.1100", "#daily=20261223.11111.300", "#cup=20261223.11111111.x"]) {
    assert.equal(readInvite(bad,date),null);
  }
});

import { duelMargin } from "../src/lib/challenge";
test("daily duel links carry an optional tie-break, legacy targets still tie",()=>{
  const round = {hits:5,ms:9800,marks:Array(5).fill(true)};
  const invite = {kind:"daily" as const,date,round};
  assert.deepEqual(readInvite(inviteCode(invite),date),invite);
  assert.ok(duelMargin(round,{...round,ms:10000})>0);
  assert.equal(duelMargin(round,{...round,ms:0}),0);
  assert.ok(duelMargin(round,{...round,hits:4,ms:1000})>0);
});

test("ranked names are public and a duplicate rolls back the start",async t=>{
  const db = createClient({url:"file::memory:"});
  t.after(()=>db.close());
  const store = await new CupStore(db).initialize();
  const ticket = (await store.start(alice,now,"Pico_24"))!;
  await store.finish(alice,ticket.id,answers(),now+12500);
  assert.equal((await store.table(bob,date)).today.rows[0].name,"Pico_24");
  await assert.rejects(store.start(bob,now,"pico_24"));
  assert.equal((await store.table(bob,date)).played,false);
  assert.ok(await store.start(bob,now,"Pico_25"));
});

test("presence counts active browsers once and never enters the rankings", async t => {
  const db = createClient({ url: "file::memory:" });
  t.after(() => db.close());
  const store = await new CupStore(db).initialize();
  assert.equal(await store.presence(alice, now), 1);
  assert.equal(await store.presence(bob, now + 1000), 2);
  assert.equal(await store.presence(alice, now + 45000), 2);
  assert.equal(await store.presence(alice, now + 121000), 1);
  assert.deepEqual((await store.table(alice, date)).today, { rows: [], total: 0 });
});

test("sample rankings rotate every UTC day with distinct names and ordered scores", () => {
  let previous = new Set<string>();
  for (let i = 0; i < 365; i++) {
    const day = new Date(now + i * 86400000).toISOString().slice(0, 10);
    const rows = exampleRankings(day);
    assert.deepEqual(rows, exampleRankings(day));
    assert.ok(rows.length >= 5 && rows.length <= 10);
    const names = new Set(rows.map(row => row.name));
    assert.equal(names.size, rows.length);
    assert.ok(rows.every((row, j) => !row.mine && row.rank === j + 1 && !previous.has(row.name)));
    assert.ok(rows.every((row, j) => !j || row.hits < rows[j-1].hits ||
      (row.hits === rows[j-1].hits && row.ms > rows[j-1].ms)));
    previous = names;
  }
});

test("the server ranks a hard solve above two easy solves and keeps legacy totals comparable", async t => {
  const db = createClient({ url: "file::memory:" });
  t.after(() => db.close());
  const store = await new CupStore(db).initialize();
  const day = "2026-12-25";
  const start = Date.parse(day + "T12:00Z");
  await db.execute({sql: "INSERT INTO cup_best VALUES (?, ?, 2, 10000)", args: [date, alice]});
  const all = answers(day);
  for (const [player, moves, points, hits, ms] of [
    [alice, all.map((m,i) => i < 2 ? m : "-"), 18, 2, 10000],
    [bob, all.map((m,i) => i === 7 ? m : "-"), 22, 1, 15000],
  ] as const) {
    const ticket = await store.start(player, start);
    const result = await store.finish(player, ticket!.id, moves, start + ms);
    assert.deepEqual(result, {hits, ms, points});
    assert.equal(await store.finish(player, ticket!.id, all, start + ms), null);
  }
  const board = await store.table(bob, day);
  assert.deepEqual(board.today.rows.map(r => [r.points, r.hits]), [[22,1],[18,2]]);
  assert.ok(board.today.rows[0].mine);
  assert.deepEqual(board.week.rows.map(r => r.points), [48,22]);
  assert.deepEqual(board.season.rows.map(r => r.points), [48,22]);
});

test("named groups are shared and player deletion leaves other memberships intact", async t => {
  const db = createClient({url:"file::memory:"});
  t.after(()=>db.close());
  const store = await new CupStore(db).initialize();
  const code = "0123456789abcdef0123456789abcdef";
  assert.equal((await store.clubInfo(code)).exists,false);
  await store.createClub(alice,code,date,"Pico friends");
  assert.deepEqual(await store.clubInfo(code),{exists:true,name:"Pico friends"});
  await store.join(bob,code,date);
  assert.equal((await store.table(bob,date)).groupName,"Pico friends");
  const ticket = await store.start(alice,now,"Alice_1");
  assert.ok(ticket);
  assert.ok(await store.finish(alice,ticket.id,answers(),now+25000));
  await store.deletePlayer(alice);
  const after = await store.table(alice,date);
  assert.equal(after.today.total,0);
  assert.equal(after.played,false);
  assert.equal(after.friends,null);
  assert.equal((await store.table(bob,date)).groupName,"Pico friends");
});
