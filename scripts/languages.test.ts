import test from "node:test";
import assert from "node:assert/strict";
import {asLanguage,labels,languageCodes} from "../src/lib/language";
import catalog from "../src/lib/locales.json";
import {parseProgress,setAppLanguageFallback} from "../src/lib/progress";
import {checks} from "../src/lib/lesson-checks";
import {dailyPuzzles} from "../src/lib/schedule";
import {solutionFrames} from "../src/lib/solution-line";

test("system defaults, unsupported tags and existing choices",()=>{
  assert.equal(asLanguage("es-MX"),"es");
  assert.equal(asLanguage("PT_br"),"pt");
  assert.equal(asLanguage("fr-CA"),"fr");
  assert.equal(asLanguage("toString"),"en");
  setAppLanguageFallback("pt");
  assert.equal(parseProgress("").language,"pt");
  for(const language of languageCodes){
    const progress=parseProgress(JSON.stringify({language,languageChosen:true,xp:942}));
    assert.equal(progress.language,language);
    assert.equal(progress.xp,942);
  }
});
test("translations keep chess coordinates, delimiters and non-empty strings",()=>{
  const squares=(text:string)=>text.match(/(?<![a-zA-Z0-9])[a-h][1-8](?![a-zA-Z0-9])/g)??[];
  for(const [text,values] of Object.entries(catalog)){
    assert.equal(values.length,3,text);
    for(const result of values){
      assert.ok(result.trim(),text);
      assert.deepEqual(squares(result),squares(text),text);
      assert.equal(result.split("|").length,text.split("|").length,text);
    }
  }
});
test("every lesson quiz has distinct answers in each locale",()=>{
  for(const lang of languageCodes){
    const t=labels(lang);
    for(const {en,it} of Object.values(checks)){
      const [question,a,b]=en.map((v,i)=>t(it[i],v));
      assert.ok(question && a && b);
      assert.notEqual(a.trim().toLowerCase(),b.trim().toLowerCase(),lang+" "+question);
    }
  }
});
test("coach translates a discovered attack with the same move sequence",()=>{
  const puzzle=dailyPuzzles("2026-12-25")[0];
  const baseline=solutionFrames(puzzle,"en");
  for(const lang of ["es","pt","fr"] as const){
    const frames=solutionFrames(puzzle,lang);
    assert.deepEqual(frames.map(f=>f.arrows),baseline.map(f=>f.arrows));
    assert.match(frames[0].text,/h2.*d7.*d2/);
    frames.forEach((f,i)=>{
      assert.doesNotMatch(f.text,/\{\d+\}|undefined/);
      assert.notEqual(f.text,baseline[i].text);
    });
  }
});
