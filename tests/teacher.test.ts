import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoClass } from "../lib/seed";
import { diagnose } from "../lib/diagnose";
import { extractAnswer } from "../lib/parse";
import { forgotToReduceTens, questions, reversedColumns } from "../lib/questions";
import { applyDemoOverride, dominantLabel, exportLabelled, groupClass, impact, liveClass, PRIORITY, type ClassSession } from "../lib/teacher";
import { addSession, clearAll, listSessions, overrideLabel, subscribe } from "../lib/store";

describe("demo class",()=>{
  it("has the requested class mix and valid computed answer signatures",async ()=>{
    const sessions=demoClass(), groups=groupClass(sessions);
    expect(sessions).toHaveLength(20); expect(sessions.every(s=>s.source === "demo" && s.results.length === 5)).toBe(true);
    expect(sessions.map(s=>s.id)).toEqual(Array.from({length:20},(_,i)=>`S${String(i+1).padStart(2,"0")}`));
    expect(PRIORITY.map(label=>groups[label].length)).toEqual([2,5,3,2,0,0,8]);
    for (const session of sessions) {
      expect(session.results.filter(r=>r.followUpText).length).toBe(1);
      for (const result of session.results) {
        const q=questions.find(q=>q.id===result.questionId)!; const label=dominantLabel(session);
        const answer=extractAnswer(result.transcript,q).value;
        if (label === "borrowing") expect(answer).toBe(forgotToReduceTens(q));
        if (label === "reversed_subtraction") expect(answer).toBe(reversedColumns(q));
        if (label === "mastered") expect(answer).toBe(q.correct);
        expect((await diagnose(q,result.transcript,{lang:session.lang})).misconception).toBe(label);
      }
    }
  });
  it("orders groups by teaching priority and keeps demo changes local",()=>{
    const seed=demoClass(), moved=applyDemoOverride(seed,"S01","52-38","mastered");
    expect(PRIORITY).toEqual(["needs_review","borrowing","reversed_subtraction","place_value","careless_slip","language_issue","mastered"]);
    expect(groupClass(moved).mastered.map(s=>s.id)).toContain("S01"); expect(groupClass(seed).borrowing.map(s=>s.id)).toContain("S01");
  });
});
describe("live data",()=>{
  beforeEach(()=>clearAll()); afterEach(()=>vi.restoreAllMocks());
  it("preserves predictions and moves the student on teacher override",()=>{
    const seed=demoClass()[0], {source:_,...session}=seed; void _;
    addSession({...session,id:"S21",results:session.results.map(r=>({...r,inputSource:"voice"}))}); const notify=vi.fn(), unsubscribe=subscribe(notify);
    overrideLabel("S21","52-38","mastered");
    const student=liveClass(listSessions())[0]; expect(groupClass([student]).mastered[0].id).toBe("S21");
    expect(student.results[0].diagnosis.misconception).toBe("borrowing"); expect(student.results[0].teacherLabel).toBe("mastered"); expect(notify).toHaveBeenCalledOnce(); unsubscribe();
  });
  it("calculates impact, including empty and small samples",()=>{
    const empty=impact([]); expect(empty.answers).toBe(0); expect(empty.classified).toBeNull(); expect(empty.medianLatencyMs).toBeNull(); expect(empty.agreement).toBeNull(); expect(empty.tooFew).toBe(true);
    const sample=demoClass()[0]; const live:ClassSession={...sample,source:"live",results:sample.results.slice(0,2).map((r,i)=>({...r,inputSource:"voice",latencyMs:i ? 300 : 100,teacherLabel:i ? "mastered" : "borrowing",followUpImproved:i===0,diagnosis:{...r.diagnosis,follow_up_question:"How?",confidence:i ? 0.4 : 0.8,misconception:i ? "needs_review" : "borrowing"}}))};
    const data=impact([live]); expect(data.children).toBe(1); expect(data.answers).toBe(2); expect(data.classified).toBe(0.5); expect(data.needsReview).toBe(0.5); expect(data.improved).toBe(1); expect(data.followUpCount).toBe(1); expect(data.medianLatencyMs).toBe(200); expect(data.agreement).toBe(0.5); expect(data.labelledCount).toBe(2); expect(data.tooFew).toBe(true);
    expect(impact(Array.from({length:5},(_,i)=>({...live,id:`S${i}`}))).tooFew).toBe(false);
  });
  it("exports labelled live answers only",()=>{
    const demo=demoClass()[0]; const live:ClassSession={...demo,id:"S21",source:"live",results:demo.results.map((r,i)=>i===0 ? {...r,inputSource:"voice",teacherLabel:"mastered"} : {...r,inputSource:"voice"})};
    const rows=exportLabelled([applyDemoOverride([demo],demo.id,"52-38","mastered")[0],live]);
    expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({questionId:"52-38",source:"real",expected_label:"mastered",predicted_label:"borrowing",lang:"hi"});
    expect(rows[0].transcript).toBe(live.results[0].transcript); expect(exportLabelled([demo])).toEqual([]);
  });
});
