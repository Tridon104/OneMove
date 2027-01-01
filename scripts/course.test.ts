import { studyDiagram } from "../src/lib/study-arrows";
import { scheduleLesson } from "../src/lib/lesson-review";
import { checks } from "../src/lib/lesson-checks";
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


test("every lesson has a bilingual question with distinct choices",()=>{
  assert.equal(Object.keys(checks).length,studies.length);
  for (const study of studies) for (const lang of ["it","en"] as const) {
    const [question,correct,other] = checks[study.id][lang];
    assert.ok(question.endsWith("?") && correct && other && correct!==other,study.id);
  }
});

test("recall spaces reviews only on due days, help resets to tomorrow",()=>{
  const initial=scheduleLesson(undefined,"2027-01-01",false);
  assert.equal(initial.due,Date.parse("2027-01-02"));
  assert.deepEqual(scheduleLesson(initial,"2027-01-01",true),initial);
  const next=scheduleLesson(initial,"2027-01-02",true);
  assert.equal(next.due,Date.parse("2027-01-05"));
  assert.equal(scheduleLesson(next,"2027-01-05",true).interval,7);
  assert.equal(scheduleLesson(next,"2027-01-05",false).interval,1);
});

test("coaching uses sentences instead of abbreviated moves",()=>{
  for (const study of studies) for (const pair of [study.tip,...cues[study.id]]) {
    for (const text of pair) {
      assert.doesNotMatch(text,/…|\.{3}|(?:^|[.!?] )([a-z]|[KQRBNCATD]x?[a-h][1-8])/u,study.id+" "+text);
    }
  }
});

test("lesson arrows show actual attacks and defences from the resulting position",()=>{
  let diagrams=0;
  for (const study of studies) for (const step of steps(study)) {
    const diagram=studyDiagram(study.id,step.answer);
    if (!diagram) continue;
    diagrams++;
    const board=new Chess(step.after);
    assert.ok(diagram.caption.every(s=>s.length>10));
    assert.ok(diagram.arrows.length>0);
    for(const {from,to} of diagram.arrows) {
      assert.ok(board.attackers(to,step.orientation).includes(from),study.id+" "+from+to);
    }
  }
  assert.ok(diagrams>60);
});

import {catalogue,outcomes,plan} from "../src/lib/academy";
test("catalogue covers both languages and keeps a returning player on the selected path",()=>{
  assert.equal(catalogue.length,studies.length);
  for(const study of studies)assert.ok(outcomes[study.id]?.every(s=>s.length>15),study.id);
  const review={due:Date.parse("2026-12-26"),interval:1};
  const progress={lessons:["italian"],lessonReviews:{italian:review}};
  assert.equal(plan(progress,"2026-12-25").due.length,0);
  assert.equal(plan(progress,"2026-12-26").due[0].lesson.id,"italian");
  assert.equal(plan(progress,"2026-12-26").next?.lesson.id,"spanish");
});

import {practicals} from "../src/lib/practicals";
import {defaultProgress} from "../src/lib/progress";
import {mergeProgress,portable} from "../src/lib/sync";

test("each unit has a distinct legal application with bilingual coaching for every decision",()=>{
  const units=course.flatMap(b=>b.units);
  const positions=new Set<string>();
  const ids=new Set<string>();
  for(const unit of units){
    const task=practicals[unit.lessons[0].id];
    assert.ok(task,unit.title[1]);
    ids.add(task.id);
    const line=steps(task);
    positions.add(line[0].fen);
    assert.ok(!unit.lessons.some(l=>steps(l)[0].fen===line[0].fen),task.id);
    assert.equal(line.length,task.decisions.length,task.id);
    assert.equal(line.at(-1)?.reply,null);
    assert.equal(line.flatMap(s=>[s.answer.san,s.reply?.san]).filter(Boolean).join(" "),task.line,task.id);
    for(const [i,s] of line.entries()){
      const board=new Chess(s.fen);
      const enemy=s.orientation==="w"?"b":"w";
      assert.equal(board.isAttacked(board.findPiece({color:enemy,type:"k"})[0],s.orientation),false,task.id);
      assert.equal(s.orientation,line[0].orientation);
      for(const field of Object.values(task.decisions[i]))assert.ok(field.length===2&&field.every(x=>x.length>10));
    }
  }
  assert.equal(positions.size,units.length);
  assert.equal(ids.size,units.length);
  assert.equal(ids.size,Object.keys(practicals).length);
});

test("advertised mating nets and the stalemate trap hold on the board",()=>{
  for(const id of ["discovery","opera","evergreen","capa-king"]){
    assert.ok(new Chess(steps(practicals[id]).at(-1)!.after).isCheckmate(),id);
  }
  const position=new Chess(practicals["capa-king"].fen);
  position.move("c8=Q");
  assert.ok(position.isStalemate());
});

test("a perfect practical result survives older backups and assisted replays in either sync direction",()=>{
  const a={...defaultProgress(),unitResults:{"test-italian":2 as const}};
  const b={...defaultProgress(),unitResults:{"test-italian":1 as const,"test-pawn":1 as const}};
  for(const merged of [mergeProgress(a,portable(b)),mergeProgress(b,portable(a))]){
    assert.deepEqual(merged.unitResults,{"test-italian":2,"test-pawn":1});
    assert.equal(merged.lessons?.length,0);
  }
  assert.equal(mergeProgress(a,portable(defaultProgress())).unitResults?.["test-italian"],2);
});

import {notes} from "../src/lib/study-notes";

test("every guided transition has an explanation and notes refer to real moves",()=>{
  for(const study of studies){
    const sequence=steps(study);
    for(const step of sequence){
      if(!step.reply)continue;
      const explanation=notes[study.id]?.[step.answer.lan]??studyDiagram(study.id,step.answer)?.caption;
      assert.ok(explanation?.every(s=>s.length>10),study.id+" "+step.answer.san);
    }
    for(const key of Object.keys(notes[study.id]??{})){
      assert.ok(sequence.some(s=>s.answer.lan===key),study.id+" "+key);
    }
  }
  for(const key in notes)assert.ok(studies.some(s=>s.id===key));
});

test("every lesson and practical starts legally and keeps both kings safe after each player's turn",()=>{
  for(const task of [...studies,...Object.values(practicals)])for(const step of steps(task)){
    for(const fen of [step.fen,step.after]){
      const board=new Chess(fen);
      const waiting=board.turn()==="w"?"b":"w";
      assert.equal(board.isAttacked(board.findPiece({color:waiting,type:"k"})[0],board.turn()),false,task.id+" "+fen);
    }
  }
});

test("Philidor keeps the rook safe and Lucena survives a rook exchange",()=>{
  const get=(id:string)=>steps(studies.find(s=>s.id===id)!);
  const position=new Chess(get("philidor")[1].after);
  assert.equal(position.isAttacked("b2","w"),false);
  const bridge=new Chess(get("lucena").at(-1)!.after);
  bridge.move("Rxc4+");bridge.move("Kxc4");
  for(const reply of bridge.moves()){
    bridge.move(reply);
    assert.ok(bridge.moves().some(m=>m.startsWith("c8=Q")));
    bridge.undo();
  }
});

import {workshops} from "../src/lib/workshops";
import {replies} from "../src/lib/workshop-replies";

test("the first suggested path follows the selected daily level",()=>{
  for (const [i,dailyTrack] of ([4,5,6,7,8] as const).entries()){
    assert.equal(plan({dailyTrack},"2027-01-01").next.band,course[[0,2,3,4,5][i]]);
  }
});

test("workshop responses are legal after each alternative and stop at terminal positions",()=>{
  const positions=new Set<string>();
  const sources=new Set<string>();
  for (const [level,unit] of workshops.entries()){
    assert.equal(unit.lessons.length,3);
    for(const task of [...unit.lessons,unit.test]){
      assert.ok(task.fen&&!positions.has(task.fen));
      positions.add(task.fen);
      if(level){
        assert.match(task.source!,/^https:\/\/lichess\.org\/training\/[a-zA-Z0-9]{5}$/);
        sources.add(task.source!);
      }
      const line=steps(task);
      assert.equal(replies[task.id]?.length,line.length,task.id);
      for(const [index,{fen,answer}] of line.entries()){
        const board=new Chess(fen);
        const row=replies[task.id][index];
        let count=0;
        for(const m of board.moves({verbose:true})){
          if(m.lan===answer.lan)continue;
          board.move(m);
          if(!board.isGameOver()){
            const reply=row[m.lan];
            assert.ok(reply,task.id+" "+m.lan);
            assert.equal(board.move({from:reply.slice(0,2),to:reply.slice(2,4),promotion:reply[4]}).lan,reply);
            board.undo();
            count++;
          }
          board.undo();
        }
        assert.equal(Object.keys(row).length,count,task.id);
      }
    }
  }
  assert.equal(sources.size,20);
});

test("the b8 workshop has both a queen capture and mating promotions",()=>{
  const final=steps(studies.find(l=>l.id==="field-00lrq")!).at(-1)!;
  for(const san of ["Qxb8#","axb8=Q#","axb8=R#"]){
    const game=new Chess(final.fen);
    game.move(san);
    assert.ok(game.isCheckmate());
  }
});
