import test from "node:test";
import assert from "node:assert/strict";
import { PUZZLES } from "../src/lib/puzzles";
import { coaching, explainMiss } from "../src/lib/coach";
import { isWinningMove, loadPuzzle, sideToMove, solutionMove } from "../src/lib/rules";
import { dailyPuzzles, trainingPuzzles, rushPuzzles } from "../src/lib/schedule";
import { assistedRun, commitStep, finished, startRun } from "../src/lib/session";
import { defaultProgress, openDailyChest, parseProgress, completeDaily } from "../src/lib/progress";
import { MISSIONS, claimMission, journalFor } from "../src/lib/missions";
import { portable, mergeProgress } from "../src/lib/sync";
import { localName } from "../src/lib/language";
import { LEVEL_BOARDS, THEMES, TITLES } from "../src/lib/rewards";

const date = "2026-12-23";
const daily = dailyPuzzles(date, 2);

test("the playable evaluator accepts all stored solutions", () => {
  for (const puzzle of PUZZLES) assert.ok(isWinningMove(puzzle, solutionMove(puzzle)).ok, puzzle.id);
});

test("training has five unique boards per side and motif", () => {
  for (const theme of ["mate", "fork", "hanging"] as const) {
    for (const side of ["w", "b"] as const) {
      const session = trainingPuzzles(theme, side, date);
      assert.equal(new Set(session.map(p => p.fen)).size, 5);
      assert.ok(session.every(p => p.theme === theme && sideToMove(p) === side));
    }
  }
});

test("a daily resumes on reload without double XP or lost assistance", () => {
  const p = parseProgress('{"xp":42,"badges":["first-solve"]}');
  const first = startRun("daily", daily, p, date);
  assistedRun(first, p);
  const resumed = startRun("daily", daily, p, date);
  assert.ok(resumed.assisted);
  const result = commitStep(p, resumed, true)!;
  assert.equal(result.marks[0], "retry");
  assert.equal(commitStep(p, resumed, true), null);
  assert.equal(p.xp, 42 + result.xp);
  for (let i = 1; i < 5; i++) commitStep(p, startRun("daily", daily, p, date), true);
  assert.equal(p.solves, 5);
  assert.equal(p.streak, 1);
  assert.ok(!p.badges.includes("perfect-daily"));
  assert.ok(p.badges.includes("trio"));
  assert.equal(p.cleanSolves, 4);
  for (const mission of MISSIONS) {
    assert.ok(claimMission(p, date, mission));
    assert.ok(!claimMission(p, date, mission));
  }
  assert.equal(journalFor(p, "2026-12-24").solved, 0);
});

test("chests require five wins, open once, and only award earned badges", () => {
  const p = defaultProgress();
  assert.deepEqual(openDailyChest(p, date), []);
  const pool = THEMES.length + TITLES.length - p.unlockedThemes.length - p.unlockedTitles.length;
  assert.ok(pool >= 84);
  for (let day = 1; day <= pool; day++) {
    const key = new Date(Date.UTC(2026, 11, day)).toISOString().slice(0,10);
    completeDaily(p, key, Array(5).fill("first"));
    completeDaily(p, key, Array(5).fill("first"));
    assert.equal(p.perfectDailies, day);
    const rewards = openDailyChest(p, key);
    assert.ok(rewards.length >= 2);
    assert.equal(rewards.filter(r=>r.kind==="title"||r.kind==="theme").length,1);
    assert.equal(new Set(p.unlockedThemes).size+new Set(p.unlockedTitles).size,day+2+[2,3,6,7].filter(step=>day>=step).length);
    assert.deepEqual(openDailyChest(p, key), []);
    assert.ok(!p.badges.includes("rush-20"));
  }
  assert.equal(p.unlockedThemes.length, THEMES.length+2);
  assert.equal(p.unlockedTitles.length, TITLES.length+2);
  assert.ok(p.badges.includes("collector"));
  assert.ok(p.badges.includes("chest-5"));
  const extra="2028-01-01";
  completeDaily(p,extra,Array(5).fill("first"));
  assert.deepEqual(openDailyChest(p,extra).map(item=>item.kind),["xp","xp"]);
  p.activeTheme="watermelon";
  p.activeTitle="Last Second Hero";
  const restored=mergeProgress(defaultProgress(),portable(p));
  assert.equal(restored.activeTheme,p.activeTheme);
  assert.equal(restored.activeTitle,p.activeTitle);
  assert.equal(restored.unlockedTitles.length,TITLES.length+2);
});

test("board palettes and bilingual names stay distinct",()=>{
  const boards=[...THEMES,...LEVEL_BOARDS];
  assert.equal(new Set(boards.map(b=>b.id)).size,boards.length);
  assert.equal(new Set(boards.map(b=>b.light+b.dark)).size,boards.length);
  for(const board of boards){
    for(const color of [board.light,board.dark,board.rim])assert.match(color,/^#[0-9a-f]{6}$/i);
  }
  for(const lang of ["en","it"] as const){
    const labels=[...TITLES,...boards.map(b=>b.name)].map(name=>localName(name,lang));
    assert.equal(new Set(labels).size,labels.length);
  }
});

test("a Rush ends after three misses and preserves the best combo immediately", () => {
  const p = defaultProgress();
  let run = startRun("rush", rushPuzzles(date), p, date);
  for (let i = 0; i < 8; i++) {
    run = commitStep(p, { ...run, index: i }, i < 5)!;
    assert.equal(finished(run), i === 7);
  }
  assert.equal(p.bestRush, 5);
  assert.equal(p.bestCombo, 5);
  assert.equal(p.rushesPlayed, 1);
  assert.ok(p.badges.includes("combo-5"));
});

test("returning to a daily preserves the combo unless a hint was used", () => {
  const p = defaultProgress();
  commitStep(p, startRun("daily", daily, p, date), true);
  const resumed = startRun("daily", daily, p, date);
  assert.equal(resumed.combo, 1);
  assistedRun(resumed, p);
  assert.equal(startRun("daily", daily, p, date).combo, 0);
});

test("English replaces the former implicit default without resetting progress, a language choice persists", () => {
  assert.equal(defaultProgress().language, "en");
  const saved = parseProgress('{"language":"it","xp":748}');
  assert.equal(saved.language, "en");
  assert.equal(saved.xp, 748);
  const optedIn = { ...saved, language: "it", languageChosen: true };
  assert.equal(parseProgress(JSON.stringify(optedIn)).language, "it");
});

import { smartCourse, noteAttempt, accuracy } from "../src/lib/training";
test("review prioritises due errors once, respects colour and unlocks boards on migration", () => {
  const {skills,unlockedThemes} = parseProgress('{"xp":320}');
  assert.ok(unlockedThemes.includes("royal") && unlockedThemes.includes("rose"));
  const puzzle = PUZZLES[0];
  noteAttempt(skills, puzzle.id, false, date);
  assert.equal(accuracy(skills,puzzle.theme),0);
  const course = smartCourse(skills,"2026-12-24","b");
  assert.equal(course[0].id,puzzle.id);
  assert.equal(new Set(course.map(p=>p.id)).size,10);
  assert.ok(course.every(p=>sideToMove(p)==="b"));
  noteAttempt(skills,puzzle.id,true,"2026-12-24");
  assert.equal(accuracy(skills,puzzle.theme),50);
  assert.equal(skills[puzzle.id].interval,2);
  assert.deepEqual(dailyPuzzles("2026-12-25", 2).map(p=>p.difficulty),[1,1,2,2,3]);
});

import { RANKS, rankForXp, nextRank } from "../src/lib/rewards";
test("all OneMove ranks have increasing thresholds and a reachable final tier",()=>{
  assert.equal(RANKS.length,24);
  for(const [i,rank] of RANKS.entries()){
    assert.equal(rankForXp(rank.minXp),rank);
    assert.equal(nextRank(rank.minXp),RANKS[i+1]??null);
  }
});

import {chapters,example} from "../src/lib/lessons";
test("every lesson has a unique key and a legal demonstration",()=>{
  const lessons=chapters.flatMap(c=>c.lessons);
  assert.equal(new Set(lessons.map(l=>l.id)).size,18);
  for(const l of lessons) {
    const {fen,after}=example(l);
    assert.notEqual(fen,after,l.id);
  }
});

import { advanced } from "../src/lib/daily-positions";
test("the five steps use richer positions while retaining the legacy course IDs",()=>{
  for(const p of PUZZLES) {
    const variant={...p,fen:advanced[p.id]};
    assert.ok(variant.fen && variant.fen!==p.fen);
    assert.ok(isWinningMove(variant,solutionMove(p)).ok,p.id);
  }
  for(const date of ["2026-12-23","2027-01-03"]){
    const course=dailyPuzzles(date, 2);
    assert.deepEqual(course.map(p=>p.rating),[300,500,1000,1500,2000]);
    assert.deepEqual(course.map(p=>p.id).sort(),dailyPuzzles(date, 1).map(p=>p.id).sort());
  }
});

import { deferDaily, recoverDaily } from "../src/lib/session";
test("review later preserves skipped puzzles without giving rewards twice",()=>{
  const progress=defaultProgress();
  for(let i=0;i<5;i++){
    const run=startRun("daily",daily,progress,date);
    if(i===1||i===4) deferDaily(progress,run);
    else commitStep(progress,run,true);
  }
  const run=startRun("daily",daily,progress,date);
  assert.equal(run.index,5);
  assert.deepEqual(openDailyChest(progress,date),[]);
  assert.equal(progress.solves,3);
  const next=recoverDaily(progress,run,1)!;
  assert.equal(recoverDaily(progress,run,1),null);
  const result=recoverDaily(progress,next,4)!;
  assert.equal(progress.solves,5);
  assert.equal(progress.cleanSolves,3);
  assert.equal(progress.streak,1);
  assert.equal(progress.perfectDailies,0);
  assert.equal(result.ms,run.ms);
  assert.ok(openDailyChest(progress,date).length);
});

test("puzzle goals hide the target and both solution squares until a hint", () => {
  for (const puzzle of PUZZLES) for (const lang of ["it", "en"] as const) {
    const coach = coaching(puzzle, loadPuzzle(puzzle), lang);
    assert.doesNotMatch(coach.objective, /[a-h][1-8]|queen|rook|bishop|knight|regina|donna|torre|alfiere|cavallo/i);
    assert.ok(coach.first.includes(coach.answer.from));
    assert.ok(!coach.first.includes(coach.answer.to));
    assert.ok(coach.second.includes(coach.answer.to));
  }
});

test("the coach distinguishes missed tactics and identifies legal replies", () => {
  for (const [id, from, to, kind] of [
    ["h001", "g7", "f8", "noCapture"], ["m037", "h7", "h6", "noCheck"],
    ["m037", "h7", "d7", "reply"], ["f073", "h6", "g7", "needKnight"],
    ["f073", "g5", "e6", "noKing"], ["f081", "c4", "a5", "noSecond"],
    ["f082", "f4", "d5", "unsafe"],
  ]) {
    const puzzle = PUZZLES.find(p => p.id === id)!;
    const verdict = isWinningMove(puzzle, { from, to });
    assert.equal(verdict.reason, "miss");
    const detail = verdict.detail;
    assert.equal(detail.kind, kind);
    assert.notEqual(explainMiss(detail, "it"), explainMiss(detail, "en"));
    if (detail.kind === "reply" || detail.kind === "unsafe") {
      const after = loadPuzzle(puzzle);
      after.move({ from, to });
      assert.ok(after.moves({ verbose: true }).some(m => m.from === detail.from && m.to === detail.to));
      assert.ok(explainMiss(detail, "it").includes(detail.from));
    }
  }
});
