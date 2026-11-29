import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { diagnose } from "../lib/diagnose";
import { flowReducer, initialFlow } from "../lib/flow";
import { questions } from "../lib/questions";
import { addSession, clearAll, listSessions, overrideLabel, saveAnswer, subscribe } from "../lib/store";
import { exportLabelled, groupClass, impact, liveClass, presenterClass } from "../lib/teacher";

describe("per-answer sessions",()=>{
  beforeEach(()=>clearAll()); afterEach(()=>clearAll());
  it("updates one session, notifies subscribers, preserves labels, and completes at five",async()=>{
    let flow=flowReducer(initialFlow,{type:"START"}); const changed=vi.fn(), unsubscribe=subscribe(changed);
    for (let index=0;index<questions.length;index++) {
      const q=questions[index], text=`${q.correct} ji`;
      flow=flowReducer(flow,{type:"LISTEN"}); flow=flowReducer(flow,{type:"HEARD",text,source:"browser",now:100,lang:"en"});
      flow=flowReducer(flow,{type:"YES"}); flow=flowReducer(flow,{type:"DIAGNOSED",diagnosis:await diagnose(q,text,{lang:"en"}),provider:"rules",now:130});
      flow=flowReducer(flow,{type:"FOLLOWUP_READY"}); flow=flowReducer(flow,{type:"FOLLOWUP_HEARD",text,now:150,lang:"en"});
      saveAnswer("S21","en",flow.result!,"voice",index===4);
      const sessions=listSessions(); expect(sessions).toHaveLength(1); expect(sessions[0].results).toHaveLength(index+1);
      expect(sessions[0].status).toBe(index===4 ? "complete" : "in_progress");
      expect(groupClass(liveClass(sessions)).mastered.map(s=>s.id)).toEqual(["S21"]);
      expect(changed).toHaveBeenCalledTimes(index+1);
      flow=flowReducer(flow,{type:"NEXT"});
    }
    overrideLabel("S21",questions[0].id,"borrowing");
    const first=listSessions()[0].results[0]; saveAnswer("S21","en",{...first,followUpText:"updated"},"voice",false);
    expect(listSessions()[0].results[0].teacherLabel).toBe("borrowing"); expect(listSessions()[0].status).toBe("complete");
    unsubscribe();
  });
  it("treats old sessions as complete and keeps demo input out of live impact and exports",async()=>{
    const q=questions[0], diagnosis=await diagnose(q,"24 ji",{lang:"en"});
    const result={questionId:q.id,transcript:"24 ji",confirmedAnswer:24,diagnosis,followUpText:"",followUpImproved:false,provider:"rules" as const,sttSource:"browser",latencyMs:10,retries:0};
    addSession({id:"S20",lang:"en",completedAt:"old",results:[result]});
    expect(listSessions()[0].status).toBe("complete"); expect(listSessions()[0].results[0].inputSource).toBe("voice");
    saveAnswer("S21","en",{...result,sttSource:"demo"},"demo_input",false);
    overrideLabel("S21",q.id,"borrowing"); overrideLabel("S20",q.id,"borrowing");
    const all=presenterClass(listSessions());
    expect(all).toHaveLength(2); expect(liveClass(all).map(s=>s.id)).toEqual(["S20"]);
    expect(impact(all).answers).toBe(1); expect(exportLabelled(all).map(row=>row.id)).toEqual(["S20-52-38-1"]);
    expect(all.find(s=>s.id==="S21")?.results[0].inputSource).toBe("demo_input");
    addSession({id:"S22",lang:"en",completedAt:"old",results:[{...result,sttSource:"demo",teacherLabel:"borrowing"}]});
    expect(listSessions().find(s=>s.id==="S22")?.results[0].inputSource).toBe("demo_input");
    expect(exportLabelled(presenterClass(listSessions()))).toHaveLength(1);
  });
});
