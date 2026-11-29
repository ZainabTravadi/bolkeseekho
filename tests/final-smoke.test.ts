import { expect, it } from "vitest";
import { diagnose } from "../lib/diagnose";
import { flowReducer, initialFlow } from "../lib/flow";
import { questions } from "../lib/questions";
import { addSession, clearAll, listSessions } from "../lib/store";
import { groupClass, liveClass } from "../lib/teacher";

it("runs a five-question session through the real rules, reducer, store and teacher grouping", async () => {
  clearAll(); let state=flowReducer(initialFlow,{type:"START"});
  for (const question of questions) {
    const transcript=`${question.correct} ji`;
    state=flowReducer(state,{type:"LISTEN"});
    state=flowReducer(state,{type:"HEARD",text:transcript,source:"mock",now:100,lang:"en"});
    state=flowReducer(state,{type:"YES"});
    state=flowReducer(state,{type:"DIAGNOSED",diagnosis:await diagnose(question,transcript,{lang:"en"}),provider:"rules",now:130});
    state=flowReducer(state,{type:"FOLLOWUP_READY"});
    state=flowReducer(state,{type:"FOLLOWUP_HEARD",text:transcript,now:150,lang:"en"});
    expect(state.result?.latencyMs).toBe(50);
    state=flowReducer(state,{type:"NEXT"});
  }
  expect(state.stage).toBe("finished");
  addSession({id:"S21",lang:"en",completedAt:"2026-01-01",results:state.results});
  expect(groupClass(liveClass(listSessions())).mastered.map(s=>s.id)).toEqual(["S21"]);
  clearAll();
});
