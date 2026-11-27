import { extractAnswer } from "./parse";
import { questions } from "./questions";
import type { Diagnosis, Lang } from "./types";

export type Result = { questionId:string; transcript:string; confirmedAnswer:number|null; diagnosis:Diagnosis; followUpText:string; followUpImproved:boolean; provider:"rules"|"sarvam"; sttSource:string; latencyMs:number; retries:number };
export type Stage = "idle"|"askingQuestion"|"listening"|"transcribing"|"confirming"|"diagnosing"|"followUpSpeaking"|"followUpListening"|"showingResult"|"finished"|"error";
export type Flow = { stage:Stage; index:number; results:Result[]; transcript:string; answer:number|null; retries:number; noCount:number; sttSource:string; speechEndedAt:number; result:Result|null; notice:"retry"|"ambiguous"|"voiceUnavailable"|"micDenied"|null };
export const initialFlow: Flow = {stage:"idle",index:0,results:[],transcript:"",answer:null,retries:0,noCount:0,sttSource:"",speechEndedAt:0,result:null,notice:null};
export type Action =
  | {type:"START"}|{type:"LISTEN"}|{type:"TRANSCRIBING"}|{type:"HEARD"; text:string; source:string; now:number; receivedAt?:number; lang?:Lang}|{type:"NO"; now:number}|{type:"YES"}
  | {type:"DIAGNOSED"; diagnosis:Diagnosis; provider:"rules"|"sarvam"; now:number}|{type:"FOLLOWUP_READY"}|{type:"FOLLOWUP_HEARD"; text:string; now:number; lang?:Lang}
  | {type:"VOICE_ERROR"; denied:boolean}|{type:"HIDDEN"}|{type:"RETRY"}|{type:"NEXT"}|{type:"RESET"};

function review(state:Flow, now:number): Flow {
  const diagnosis:Diagnosis = {answer_correct:false,misconception:"needs_review",confidence:0.2,evidence:state.transcript.trim().slice(0,140),follow_up_question:"",teacher_note:"Review the response with the student."};
  const result:Result = {questionId:questions[state.index].id,transcript:state.transcript,confirmedAnswer:null,diagnosis,followUpText:"",followUpImproved:false,provider:"rules",sttSource:state.sttSource,latencyMs:Math.max(0,now-state.speechEndedAt),retries:state.retries};
  return {...state,stage:"showingResult",result,notice:null};
}
export function flowReducer(state:Flow, action:Action):Flow {
  switch (action.type) {
    case "START": return state.stage === "idle" ? {...state,stage:"askingQuestion"} : state;
    case "LISTEN": return state.stage === "askingQuestion" || state.stage === "error" ? {...state,stage:"listening",notice:null} : state;
    case "TRANSCRIBING": return state.stage === "listening" ? {...state,stage:"transcribing"} : state;
    case "HEARD": {
      if (state.stage !== "listening" && state.stage !== "transcribing") return state;
      const text=action.text.trim(), parsed=extractAnswer(text,questions[state.index],action.lang);
      const next={...state,transcript:text,answer:parsed.value,sttSource:action.source,speechEndedAt:action.now};
      if (text.length < 3 || parsed.value === null) {
        const failed={...next,retries:state.retries+1};
        return failed.retries >= 2 ? review(failed,action.receivedAt ?? action.now) : {...failed,stage:"askingQuestion",notice:"retry"};
      }
      if (parsed.ambiguous) return {...next,stage:"askingQuestion",notice:"ambiguous"};
      return {...next,stage:"confirming",notice:null};
    }
    case "NO": {
      if (state.stage !== "confirming") return state;
      const noCount=state.noCount+1, next={...state,noCount,retries:state.retries+1};
      return noCount >= 2 ? review(next,action.now) : {...next,stage:"askingQuestion",notice:"retry"};
    }
    case "YES": return state.stage === "confirming" ? {...state,stage:"diagnosing"} : state;
    case "DIAGNOSED": {
      if (state.stage !== "diagnosing") return state;
      const diagnosis = action.diagnosis.confidence < 0.6 ? {...action.diagnosis,misconception:"needs_review" as const} : action.diagnosis;
      const result:Result = {questionId:questions[state.index].id,transcript:state.transcript,confirmedAnswer:state.answer,diagnosis,followUpText:"",followUpImproved:false,provider:action.provider,sttSource:state.sttSource,latencyMs:Math.max(0,action.now-state.speechEndedAt),retries:state.retries};
      return {...state,result,stage:diagnosis.misconception === "needs_review" ? "showingResult" : "followUpSpeaking"};
    }
    case "FOLLOWUP_READY": return state.stage === "followUpSpeaking" ? {...state,stage:"followUpListening"} : state;
    case "FOLLOWUP_HEARD": {
      if (state.stage !== "followUpListening" || !state.result) return state;
      const parsed=extractAnswer(action.text,questions[state.index],action.lang);
      return {...state,stage:"showingResult",result:{...state.result,followUpText:action.text.trim(),followUpImproved:parsed.value === questions[state.index].correct && !parsed.ambiguous,latencyMs:Math.max(0,action.now-state.speechEndedAt)}};
    }
    case "VOICE_ERROR": return state.stage === "followUpListening" ? {...state,notice:action.denied ? "micDenied" : "voiceUnavailable"} : {...state,stage:"error",notice:action.denied ? "micDenied" : "voiceUnavailable"};
    case "HIDDEN": return ["idle","finished","showingResult"].includes(state.stage) ? state : {...state,stage:"askingQuestion",transcript:"",answer:null,result:null,notice:null};
    case "RETRY": return state.stage === "error" ? {...state,stage:"askingQuestion",notice:null} : state;
    case "NEXT": {
      if (state.stage !== "showingResult" || !state.result) return state;
      const results=[...state.results,state.result];
      return {...initialFlow,results,index:state.index+1,stage:state.index+1 >= questions.length ? "finished" : "askingQuestion"};
    }
    case "RESET": return initialFlow;
  }
}
