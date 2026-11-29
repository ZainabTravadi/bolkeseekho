import type { Session, StoredResult } from "./store";
import type { Label } from "./types";

export type ClassSession = Omit<Session,"source"> & {source:"demo"|"live"};
export const PRIORITY:Label[] = ["needs_review","borrowing","reversed_subtraction","place_value","careless_slip","language_issue","mastered"];
const voice = (answer:StoredResult) => (answer.inputSource ?? (answer.sttSource === "demo" ? "demo_input" : "voice")) === "voice";
export const presenterClass = (sessions:(Session|ClassSession)[]):ClassSession[] => sessions.filter(s => !s.source || s.source === "live").map(s => ({...s,source:"live"}));
export const liveClass = (sessions:(Session|ClassSession)[]):ClassSession[] => presenterClass(sessions).map(s=>({...s,results:s.results.filter(voice)})).filter(s=>s.results.length > 0);
export function dominantLabel(session:ClassSession):Label {
  // Teacher decisions take precedence; ties use teaching priority, never a score.
  const labelled=session.results.filter(r=>r.teacherLabel);
  const labels=labelled.length ? labelled.map(r=>r.teacherLabel!) : session.results.map(r=>r.diagnosis.confidence < 0.6 ? "needs_review" : r.diagnosis.misconception);
  if (!labels.length) return "needs_review";
  return PRIORITY.reduce((best,label) => labels.filter(x=>x===label).length > labels.filter(x=>x===best).length ? label : best,PRIORITY[0]);
}
export function groupClass(sessions:ClassSession[]):Record<Label,ClassSession[]> {
  const groups=Object.fromEntries(PRIORITY.map(label=>[label,[]])) as unknown as Record<Label,ClassSession[]>;
  for (const session of sessions) groups[dominantLabel(session)].push(session);
  for (const label of PRIORITY) groups[label].sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
  return groups;
}
export function applyDemoOverride(sessions:ClassSession[], sessionId:string, questionId:string, label:Label):ClassSession[] {
  return sessions.map(s=>s.source === "demo" && s.id === sessionId ? {...s,results:s.results.map(r=>r.questionId === questionId ? {...r,teacherLabel:label} : r)} : s);
}
export function impact(sessions:ClassSession[]) {
  const live=liveClass(sessions.filter(s=>s.source === "live")), answers=live.flatMap(s=>s.results), labelled=answers.filter(r=>r.teacherLabel !== undefined);
  const followed=answers.filter(r=>r.diagnosis.confidence>=0.6 && r.diagnosis.misconception !== "needs_review" && r.diagnosis.follow_up_question.trim().length > 0);
  const latencies=answers.map(r=>r.latencyMs).filter(n=>Number.isFinite(n) && n>=0).sort((a,b)=>a-b);
  const middle=Math.floor(latencies.length/2);
  const median=latencies.length === 0 ? null : latencies.length%2 ? latencies[middle] : (latencies[middle-1]+latencies[middle])/2;
  const ratio=(n:number,d:number) => d ? n/d : null;
  return {children:new Set(live.map(s=>s.id)).size,answers:answers.length,classified:ratio(answers.filter(r=>r.diagnosis.confidence>=0.6).length,answers.length),needsReview:ratio(answers.filter(r=>r.diagnosis.confidence<0.6 || r.diagnosis.misconception === "needs_review").length,answers.length),improved:ratio(followed.filter(r=>r.followUpImproved).length,followed.length),followUpCount:followed.length,medianLatencyMs:median,agreement:ratio(labelled.filter(r=>r.teacherLabel===r.diagnosis.misconception).length,labelled.length),labelledCount:labelled.length,tooFew:labelled.length<10};
}
export function exportLabelled(sessions:ClassSession[]) {
  return sessions.filter(s=>s.source === "live").flatMap(s=>s.results.flatMap((r:StoredResult,index)=>r.teacherLabel && voice(r) ? [{id:`${s.id}-${r.questionId}-${index+1}`,questionId:r.questionId,transcript:r.transcript,lang:s.lang,expected_label:r.teacherLabel,predicted_label:r.diagnosis.misconception,source:"real" as const}] : []));
}
