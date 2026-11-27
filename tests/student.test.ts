import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flowReducer, initialFlow, type Flow } from "../lib/flow";
import { strings } from "../lib/i18n";
import { questions } from "../lib/questions";
import { studentDiagnosis } from "../lib/studentDiagnosis";
import { addSession, clearAll, listSessions, nextStudentId, overrideLabel, subscribe } from "../lib/store";
import type { Diagnosis } from "../lib/types";

const diagnosis:Diagnosis={answer_correct:true,misconception:"mastered",confidence:0.9,evidence:"14 ji",follow_up_question:"How?",teacher_note:"Check."};
const start=() => flowReducer(initialFlow,{type:"START"});
const hear=(s:Flow,text:string) => flowReducer(flowReducer(s,{type:"LISTEN"}),{type:"HEARD",text,source:"demo",now:100});
const confirm=(s:Flow) => flowReducer(s,{type:"YES"});
const diagnosed=(s:Flow,d:Diagnosis=diagnosis) => flowReducer(s,{type:"DIAGNOSED",diagnosis:d,provider:"rules",now:150});
describe("student flow",() => {
  it("completes five questions in order and records follow-up improvement",() => {
    let s=start();
    for (const question of questions) {
      s=hear(s,`${question.correct} ji`); expect(s.stage).toBe("confirming"); s=diagnosed(confirm(s)); expect(s.stage).toBe("followUpSpeaking");
      s=flowReducer(s,{type:"FOLLOWUP_READY"}); s=flowReducer(s,{type:"FOLLOWUP_HEARD",text:`${question.correct} ji`,now:200});
      expect(s.result?.followUpImproved).toBe(true); expect(s.result?.confirmedAnswer).toBe(question.correct); expect(s.result?.latencyMs).toBe(100);
      s=flowReducer(s,{type:"NEXT"});
    }
    expect(s.stage).toBe("finished"); expect(s.results.map(r=>r.questionId)).toEqual(questions.map(q=>q.id));
  });
  it("marks review after two silent responses",() => { let s=hear(start(),""); expect(s.notice).toBe("retry"); s=hear(s,""); expect(s.stage).toBe("showingResult"); expect(s.result?.diagnosis.misconception).toBe("needs_review"); expect(s.result?.retries).toBe(2); });
  it("marks review after two rejected confirmations",() => { let s=hear(start(),"14 ji"); s=flowReducer(s,{type:"NO",now:150}); expect(s.stage).toBe("askingQuestion"); s=hear(s,"24 ji"); s=flowReducer(s,{type:"NO",now:200}); expect(s.result?.diagnosis.misconception).toBe("needs_review"); expect(s.result?.latencyMs).toBe(100); });
  it("skips follow-up for low confidence",() => { const s=diagnosed(confirm(hear(start(),"14 ji")),{...diagnosis,confidence:0.5}); expect(s.stage).toBe("showingResult"); expect(s.result?.diagnosis.misconception).toBe("needs_review"); });
  it("asks for a single number when ambiguous",() => { const s=hear(start(),"14 or 24"); expect(s.stage).toBe("askingQuestion"); expect(s.notice).toBe("ambiguous"); });
  it("keeps follow-up open for demos when permission is denied",() => { let s=diagnosed(confirm(hear(start(),"14 ji"))); s=flowReducer(s,{type:"FOLLOWUP_READY"}); s=flowReducer(s,{type:"VOICE_ERROR",denied:true}); expect(s.stage).toBe("followUpListening"); expect(s.notice).toBe("micDenied"); });
  it("falls back to local rules after an API failure",async () => { vi.stubGlobal("fetch",vi.fn().mockRejectedValue(new Error("offline"))); const result=await studentDiagnosis(questions[0],"24 ji","en"); expect(result.provider).toBe("rules"); expect(result.diagnosis.misconception).toBe("borrowing"); vi.unstubAllGlobals(); });
});
it("has matching translation keys",()=>expect(Object.keys(strings.hi).sort()).toEqual(Object.keys(strings.en).sort()));
describe("session store",()=>{
  beforeEach(()=>clearAll()); afterEach(()=>vi.unstubAllGlobals());
  it("adds, lists, overrides and notifies",()=>{
    const changed=vi.fn(), unsubscribe=subscribe(changed); const id=nextStudentId(); expect(id).toBe("S21");
    let s=diagnosed(confirm(hear(start(),"14 ji"))); s=flowReducer(s,{type:"FOLLOWUP_READY"}); s=flowReducer(s,{type:"FOLLOWUP_HEARD",text:"14 ji",now:200});
    addSession({id,lang:"en",completedAt:"2026-01-01",results:[s.result!]}); expect(listSessions()).toHaveLength(1);
    overrideLabel(id,questions[0].id,"borrowing"); expect(listSessions()[0].results[0].teacherLabel).toBe("borrowing"); expect(listSessions()[0].results[0].diagnosis.misconception).toBe("mastered"); expect(changed).toHaveBeenCalledTimes(3);
    unsubscribe(); clearAll(); expect(listSessions()).toEqual([]); expect(changed).toHaveBeenCalledTimes(3);
  });
  it("uses memory when storage is blocked",()=>{ vi.stubGlobal("window",{localStorage:{getItem(){throw new Error("blocked");},setItem(){throw new Error("blocked");}}}); expect(()=>nextStudentId()).not.toThrow(); expect(listSessions()).toEqual([]); });
});
