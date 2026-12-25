import { compareScores, cupPoints, CUP_TOTAL, scoreMoves } from "../src/lib/cup";
import test from "node:test";
import assert from "node:assert/strict";
import { ratedPractice, smartCourse, noteAttempt } from "../src/lib/training";
import { cupPuzzles, dailyPuzzles, todayKey, rushPuzzles } from "../src/lib/schedule";
import { isWinningMove, loadPuzzle, parseMove, solutionMove } from "../src/lib/rules";
import { coaching } from "../src/lib/coach";
import { baseXp, commitStep, startRun } from "../src/lib/session";
import { defaultProgress, recordCup } from "../src/lib/progress";
import { inviteCode, readInvite } from "../src/lib/challenge";
import type { Puzzle } from "../src/lib/puzzles";

const days = Array.from({ length: 90 }, (_, i) => todayKey(new Date(Date.UTC(2026, 11, 26 + i))));

function verify(puzzle: Puzzle) {
  const tactic = puzzle.tactic!;
  const chess = loadPuzzle(puzzle);
  assert.ok(!chess.isGameOver() && chess.moves().length >= 10);
  assert.equal(chess.turn() === "w" ? "b" : "w", chess.get(parseMove(tactic.last).to as import("chess.js").Square)?.color);
  assert.ok(isWinningMove(puzzle, solutionMove(puzzle)).ok, puzzle.id);
  for (const language of ["en", "it"] as const) {
    const coach = coaching(puzzle, chess, language);
    assert.ok(coach.why);
    assert.equal(coach.objective, language === "it" ? "Trova la mossa migliore." : "Find the best move.");
  }
  const alt = tactic.replies.split(" ")[0];
  const verdict = isWinningMove(puzzle, parseMove(alt.slice(0, 4)));
  assert.equal(verdict.reason, "miss");
  assert.equal(verdict.detail.kind, "counter");
  const line = tactic.line.split(" ");
  assert.equal(puzzle.solution, line[0]);
  assert.equal(line.length % 2, 1);
  for (const move of line) chess.move(parseMove(move));
  assert.equal(chess.isCheckmate(), tactic.motif.startsWith("mateIn"), puzzle.id);
}

test("90 Daily Fives have distinct game positions, increasing ratings, rewards and legal continuations", () => {
  const seen = new Set<string>();
  for (const day of days) {
    const puzzles = dailyPuzzles(day);
    assert.equal(puzzles.length, 5);
    assert.equal(puzzles.filter(p => p.theme === "mate").length, 1);
    assert.ok(new Set(puzzles.map(p => p.tactic?.motif)).size >= 4);
    const progress = defaultProgress();
    for (const [i, puzzle] of puzzles.entries()) {
      verify(puzzle);
      seen.add(puzzle.fen.split(" ")[0]);
      if (i) {
        assert.ok(puzzle.rating! > puzzles[i-1].rating!);
        assert.ok(baseXp(puzzle) > baseXp(puzzles[i-1]));
      }
      const run = startRun("daily", puzzles, progress, day);
      const next = commitStep(progress, { ...run, assisted: true }, true)!;
      assert.equal(next.xp - run.xp, baseXp(puzzle));
    }
    assert.ok(progress.daily[day].completed);
  }
  assert.equal(seen.size, 450);
});

test("old duels and rated Daily Five links retain their original courses", () => {
  for (const course of [undefined, 2, 3] as const) {
    const invite = { kind: "daily" as const, date: days[0], course,
      round: { marks: Array(5).fill(true), hits: 5, ms: 8700 } };
    const read = readInvite(inviteCode(invite), days[0])!;
    assert.equal(read.course, course);
    const puzzle = dailyPuzzles(read.date, read.course ?? 1)[0];
    assert.equal(!!puzzle.tactic, course === 3);
    assert.equal(!!puzzle.rating, !!course);
  }
});

test("90 Cups add 720 different game positions and use the same weights on the server and client", () => {
  const seen = new Set(days.flatMap(day => dailyPuzzles(day).map(p => p.fen.split(" ")[0])));
  for (const day of days) {
    const course = cupPuzzles(day);
    assert.equal(course.length, 8);
    assert.equal(course.filter(p => p.fen.includes(" w ")).length, 4);
    assert.deepEqual(scoreMoves(day, course.map(p => p.solution)), {hits: 8, points: CUP_TOTAL});
    for (const [i, puzzle] of course.entries()) {
      verify(puzzle);
      if (i) assert.ok(puzzle.rating! > course[i-1].rating!);
      seen.add(puzzle.fen.split(" ")[0]);
    }
  }
  assert.equal(seen.size, 1170);
  const a = {hits: 1, ms: 10000, marks: [false,false,false,false,false,false,false,true]};
  const b = {hits: 2, ms: 9000, marks: [true,true,false,false,false,false,false,false]};
  assert.ok(cupPoints(a.marks) > cupPoints(b.marks));
  assert.ok(compareScores(a, b, days[0]) > 0);
  assert.ok(compareScores(a, {...a, ms: 9000}, days[0]) < 0);
});

test("practice and Rush use distinct past positions and never reveal today's puzzles",()=>{
  for (const date of days) {
    const excluded = new Set([...dailyPuzzles(date),...cupPuzzles(date)].map(p=>p.id));
    const rush = rushPuzzles("seed",date);
    assert.equal(new Set(rush.map(p=>p.id)).size,40);
    assert.ok(rush.every((p,i)=>p.tactic && !excluded.has(p.id) && (!i || p.rating!>=rush[i-1].rating!)));
    for (const side of ["w","b","any"] as const) for (const level of [1,2,3] as const) {
      const session=ratedPractice({},date,side,level,"seed");
      assert.equal(new Set(session.map(p=>p.id)).size,5);
      assert.ok(session.every(p=>!excluded.has(p.id) && p.difficulty===level &&
        (side==="any" || p.fen.split(" ")[1]===side)));
    }
  }
});

test("Smart Training reviews mistakes from Daily and Cup, respecting side and due dates",()=>{
  const progress=defaultProgress();
  const day=days[0], cup=cupPuzzles(day), daily=dailyPuzzles(day);
  recordCup(progress,day,{ms:10000,hits:7,marks:cup.map((_,i)=>i!==4)});
  noteAttempt(progress.skills,daily[3].id,false,day);
  const errors = [cup[4],daily[3]];
  assert.ok(smartCourse(progress.skills,day,"any").every(p=>!errors.some(e=>e.id===p.id)));
  for (const side of ["w","b","any"] as const) {
    const practice=smartCourse(progress.skills,days[1],side);
    const review=errors.filter(p=>side==="any" || p.fen.includes(" "+side+" "));
    assert.deepEqual(new Set(practice.slice(0,review.length).map(p=>p.id)),new Set(review.map(p=>p.id)));
    assert.equal(new Set(practice.map(p=>p.id)).size,10);
    assert.ok(practice.every(p=>side==="any" || p.fen.includes(" "+side+" ")));
    assert.ok(practice.every(p=>p.id!==cup[0].id));
  }
});
