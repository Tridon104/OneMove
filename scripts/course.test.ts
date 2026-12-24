import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { cues } from "../src/lib/study-coach";
import { course, steps } from "../src/lib/course";
import { chapters } from "../src/lib/lessons";

const studies = course.flatMap(b => b.units.flatMap(u => u.lessons));

test("each study has one place and existing progress remains valid", () => {
  const ids = new Set(studies.map(s => s.id));
  assert.equal(ids.size, studies.length);
  for (const lesson of chapters.flatMap(c => c.lessons)) assert.ok(ids.has(lesson.id));
  assert.ok(course.some(b => b.rating === "2000+"));
});

test("play every variation, keeping the learner's side and ending on their move", () => {
  for (const study of studies) {
    const line = steps(study);
    assert.equal(line.flatMap(s => [s.answer.san, s.reply?.san]).filter(Boolean).join(" "), study.line, study.id);
    for (const [i, step] of line.entries()) {
      assert.equal(step.orientation, line[0].orientation);
      assert.equal(step.reply?.after, line[i+1]?.fen, study.id);
    }
    const last = line.at(-1)!;
    assert.equal(last.reply, null);
    assert.equal(new Chess(last.after).isCheckmate(), study.line.endsWith("#"), study.id);
  }
});

test("Saavedra's queen allows stalemate while a rook leaves an escape square", () => {
  const step = steps(studies.find(s => s.id === "saavedra")!).find(s => s.answer.promotion)!;
  for (const piece of ["q","r"]) {
    const board = new Chess(step.fen);
    board.move({from:"c7", to:"c8", promotion:piece});
    board.move("Rc4+");
    board.move({from:"c8", to:"c4"});
    assert.equal(board.isStalemate(), piece === "q");
  }
});


test("every lesson has multiple decisions and bilingual coaching at every turn", () => {
  for (const study of studies) {
    const line = steps(study);
    assert.ok(line.length >= 2, study.id);
    assert.equal(cues[study.id]?.length, line.length, study.id);
    for(const cue of cues[study.id]) assert.ok(cue.every(text=>text.trim().length > 15));
    for (const step of line) assert.ok(!new Chess(step.fen).isGameOver(), study.id);
  }
  assert.equal(studies.find(s=>s.id==="italian")?.line,"e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O");
});
