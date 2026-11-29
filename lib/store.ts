import type { Result } from "./flow";
import type { Label, Lang } from "./types";

export type InputSource = "voice" | "demo_input";
export type StoredResult = Result & { teacherLabel?:Label; inputSource?:InputSource };
export type Session = { id:string; lang:Lang; completedAt:string; source?:"live"; status?:"in_progress"|"complete"; results:StoredResult[] };
type Data = { nextId:number; sessions:Session[] };
const KEY = "bolkeseekho.sessions.v1";
let memory:Data = {nextId:21,sessions:[]};
let storageFailed = false;
const listeners = new Set<() => void>();
let channel:BroadcastChannel | undefined;
function read(): Data {
  if (typeof window === "undefined" || storageFailed) return memory;
  try { const raw=window.localStorage.getItem(KEY); if (!raw) return memory; const value=JSON.parse(raw); if (!Array.isArray(value.sessions) || !Number.isInteger(value.nextId)) throw new Error("Invalid store"); memory=value; } catch { storageFailed=true; }
  return memory;
}
function write(value:Data) {
  memory=value;
  if (typeof window !== "undefined" && !storageFailed) { try { window.localStorage.setItem(KEY,JSON.stringify(value)); } catch { storageFailed=true; } }
  listeners.forEach(fn => fn());
  try { channel?.postMessage("changed"); } catch { /* Storage events remain available. */ }
}
export function nextStudentId():string { const data=read(); const id=`S${data.nextId}`; write({...data,nextId:data.nextId+1}); return id; }
export function addSession(session:Session):void { const data=read(); write({...data,sessions:[...data.sessions,{...session,source:"live"}]}); }
const normalize = (session:Session):Session => ({...session,status:session.status ?? "complete",results:session.results.map(result=>({...result,inputSource:result.inputSource ?? (result.sttSource === "demo" ? "demo_input" : "voice")}))});
export function listSessions():Session[] { return structuredClone(read().sessions.map(normalize)); }
export function saveAnswer(id:string, lang:Lang, result:Result, inputSource:InputSource, complete:boolean):void {
  const data=read(), index=data.sessions.findIndex(session=>session.id===id);
  const session=index < 0 ? {id,lang,completedAt:new Date().toISOString(),source:"live" as const,status:"in_progress" as const,results:[]} : normalize(data.sessions[index]);
  const previous=session.results.find(answer=>answer.questionId===result.questionId);
  const answer:StoredResult={...result,inputSource,...(previous?.teacherLabel ? {teacherLabel:previous.teacherLabel} : {})};
  const results=previous ? session.results.map(item=>item.questionId===result.questionId ? answer : item) : [...session.results,answer];
  const updated:Session={...session,lang,results,status:complete || session.status === "complete" ? "complete" : "in_progress",completedAt:complete ? new Date().toISOString() : session.completedAt};
  if (index >= 0 && JSON.stringify(normalize(data.sessions[index])) === JSON.stringify(updated)) return;
  const sessions=[...data.sessions]; if (index < 0) sessions.push(updated); else sessions[index]=updated;
  write({...data,sessions});
}
export function overrideLabel(sessionId:string, questionId:string, label:Label):void {
  const data=read(); write({...data,sessions:data.sessions.map(s => s.id === sessionId ? {...s,results:s.results.map(r => r.questionId === questionId ? {...r,teacherLabel:label} : r)} : s)});
}
export function clearAll():void { write({nextId:21,sessions:[]}); }
const onStorage = (event:StorageEvent) => { if (event.key === KEY) { read(); listeners.forEach(fn => fn()); } };
export function subscribe(callback:() => void):() => void {
  listeners.add(callback);
  if (typeof window !== "undefined" && listeners.size === 1) {
    window.addEventListener("storage",onStorage);
    try { if (typeof BroadcastChannel !== "undefined") { channel = new BroadcastChannel(KEY); channel.onmessage = () => { read(); listeners.forEach(fn => fn()); }; } } catch { /* Storage events remain available. */ }
  }
  return () => { listeners.delete(callback); if (typeof window !== "undefined" && listeners.size === 0) { window.removeEventListener("storage",onStorage); channel?.close(); channel=undefined; } };
}
