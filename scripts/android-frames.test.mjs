import {test} from "node:test";
import assert from "node:assert/strict";
import {frames,summary} from "./android-frames.mjs";
test("frame diagnostics follow device deadlines and ignore partial or repeated rows",()=>{
  const seen=new Set();
  const raw="Flags,IntendedVsync,FrameDeadline,FrameCompleted,\n0,100,8000100,9000100,\n0,200,16666200,12000200,\n0,300,500,0,\n1,400,500,900,\n0,500,900,9223372036854775807,";
  const values=frames(raw,seen);
  assert.equal(frames(raw,seen).length,0);
  assert.deepEqual(summary(values),{frames:2,medianMs:9,p95Ms:12,worstMs:12,over50ms:0,deadlines:2,missedPercent:50});
  assert.equal(summary(frames("Flags,IntendedVsync,FrameCompleted\n0,50,70000050")).missedPercent,null);
  assert.throws(()=>summary([]));
});
