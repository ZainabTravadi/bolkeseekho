"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { copy } from "@/lib/i18n";
import { flowReducer, initialFlow } from "@/lib/flow";
import { forgotToReduceTens, questions, reversedColumns } from "@/lib/questions";
import { studentDiagnosis } from "@/lib/studentDiagnosis";
import { extractAnswer } from "@/lib/parse";
import { saveAnswer, nextStudentId } from "@/lib/store";
import { getStt, getTts } from "@/lib/speech/factory";
import { retryMessage } from "@/lib/speech/retryMessage";
import type { RecordingDiagnostics, RecordingIssue } from "@/lib/speech/types";
import type { Lang } from "@/lib/types";
import { guEnabled, LanguageSwitcher } from "./LanguageSwitcher";

const button = "min-h-16 rounded-2xl px-6 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-blue-700";
export default function StudentExperience() {
  const [flow,dispatch]=useReducer(flowReducer,initialFlow);
  const [lang,setLang]=useState<Lang>("hi");
  const [demo,setDemo]=useState(false), [available,setAvailable]=useState<boolean|null>(null), [debug,setDebug]=useState(false), [followListening,setFollowListening]=useState(false);
  const [ttsSource,setTtsSource]=useState("unsupported"), [lastTtsSource,setLastTtsSource]=useState("unsupported");
  const [recording,setRecording]=useState<RecordingDiagnostics|null>(null), [micLevel,setMicLevel]=useState(0), [recordingIssue,setRecordingIssue]=useState<RecordingIssue|undefined>();
  const recordingRef=useRef<RecordingDiagnostics|null>(null);
  const [presenterInput,setPresenterInput]=useState(false), [pendingSample,setPendingSample]=useState<string|null>(null), [pendingCount,setPendingCount]=useState(0);
  const commandRef=useRef<(data: { action:string; value?:string })=>void>(()=>{});
  const sampleRef=useRef<(text:string)=>void>(()=>{});
  const studentId=useRef<string|null>(null), generation=useRef(0), activeStt=useRef<Awaited<ReturnType<typeof getStt>>|null>(null), activeTts=useRef<Awaited<ReturnType<typeof getTts>>|null>(null);
  const tapLock=useRef(false);
  const demoFollowUp=useRef(false);
  const q=questions[Math.min(flow.index,questions.length-1)], t=copy(lang);
  useEffect(() => {
    const runGeneration = generation;
    try { const saved=localStorage.getItem("bolkeseekho.lang"); if (saved === "hi" || saved === "en" || (saved === "gu" && guEnabled)) setLang(saved); } catch { /* Defaults remain usable. */ }
    setDebug(new URLSearchParams(window.location.search).get("debug") === "1");
    return () => { runGeneration.current++; activeStt.current?.cancel(); activeTts.current?.cancel(); };
  },[]);
  useEffect(() => { tapLock.current=false; },[flow]);
  useEffect(() => {
    const interrupt=() => { generation.current++; tapLock.current=false; activeStt.current?.cancel(); activeTts.current?.cancel(); setFollowListening(false); dispatch({type:"HIDDEN"}); };
    const visibility=() => { if (document.hidden) interrupt(); };
    document.addEventListener("visibilitychange",visibility); window.addEventListener("offline",interrupt); return () => { document.removeEventListener("visibilitychange",visibility); window.removeEventListener("offline",interrupt); };
  },[]);
  useEffect(() => {
    if (flow.stage === "idle" || flow.stage === "finished" || !navigator.wakeLock) return;
    let lock:WakeLockSentinel | undefined; let disposed=false;
    const acquire=async () => { if (document.hidden || disposed) return; try { const acquired=await navigator.wakeLock.request("screen"); if (disposed || document.hidden) await acquired.release(); else lock=acquired; } catch { /* Wake lock is optional. */ } };
    const visibility=() => { if (document.hidden) { void lock?.release(); lock=undefined; } else void acquire(); };
    void acquire(); document.addEventListener("visibilitychange",visibility);
    return () => { disposed=true; document.removeEventListener("visibilitychange",visibility); void lock?.release(); };
  },[flow.stage]);
  useEffect(() => { let alive=true; getStt(lang).then(adapter => { if (alive) { setAvailable(adapter.voiceAvailable); if (!adapter.voiceAvailable) setDemo(true); } }); return () => { alive=false; }; },[lang]);
  useEffect(() => { document.documentElement.lang=lang; window.dispatchEvent(new Event("bolkeseekho-language")); },[lang]);
  const changeLang = (next:Lang) => { setLang(next); document.documentElement.lang=next; try { localStorage.setItem("bolkeseekho.lang",next); window.dispatchEvent(new Event("bolkeseekho-language")); } catch { /* Keep the current selection in memory. */ } };
  useEffect(()=>{ if (window.parent === window || new URLSearchParams(location.search).get("presenter") !== "1") return; const receive=(event:MessageEvent)=>{ if (event.origin === location.origin && event.source === window.parent && event.data?.type === "bolke-presenter") commandRef.current(event.data); }; window.addEventListener("message",receive); return ()=>window.removeEventListener("message",receive); },[]);
  useEffect(()=>{ if (window.parent === window || new URLSearchParams(location.search).get("presenter") !== "1") return; const key=(event:KeyboardEvent)=>{ if (!event.ctrlKey && !event.metaKey && !event.altKey && !/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement)?.tagName ?? "")) window.parent.postMessage({type:"bolke-shortcut",key:event.key},location.origin); }; window.addEventListener("keydown",key); return ()=>window.removeEventListener("keydown",key); },[]);
  useEffect(()=>{ if (window.parent !== window && new URLSearchParams(location.search).get("presenter") === "1") window.parent.postMessage({type:"bolke-flow",stage:flow.stage,index:flow.index,transcript:flow.transcript,answer:flow.answer,source:flow.sttSource,diagnosis:flow.result?.diagnosis ?? null,latencyMs:flow.result?.latencyMs ?? null},location.origin); },[flow]);
  useEffect(()=>{ if (flow.result && studentId.current) saveAnswer(studentId.current,lang,flow.result,flow.result.sttSource === "demo" || demoFollowUp.current ? "demo_input" : "voice",flow.index === questions.length-1 && flow.stage === "showingResult"); },[flow.result,flow.index,flow.stage,lang]);
  async function speak(text:string, selectedLang=lang) {
    const turn=generation.current;
    try { const adapter=await getTts(selectedLang); if (turn !== generation.current || document.hidden) return "unsupported"; activeTts.current=adapter; if (adapter.voiceAvailable) { await adapter.speak(text,selectedLang); if (turn === generation.current) setTtsSource(adapter.source); return adapter.source; } } catch { /* Visual flow remains available. */ }
    setTtsSource("unsupported"); return "unsupported";
  }
  function start() { if (tapLock.current) return; tapLock.current=true; studentId.current ??= nextStudentId(); dispatch({type:"START"}); void speak(q[lang]); }
  async function listen(followUp=false) {
    if (tapLock.current && !followUp) return; tapLock.current=true;
    setRecordingIssue(undefined); if (debug) { recordingRef.current=null; setRecording(null); setMicLevel(0); }
    const turn=generation.current; if (!followUp) dispatch({type:"LISTEN"}); else setFollowListening(true);
    try {
      const adapter=await getStt(lang); activeStt.current=adapter;
      if (turn !== generation.current || document.hidden) return;
      if (!adapter.voiceAvailable) throw new Error("unsupported");
      const response=await adapter.listen({lang,...(debug ? {onLevel:(level:number)=>{if (turn === generation.current) setMicLevel(level);},onDiagnostics:(details:RecordingDiagnostics)=>{if (turn === generation.current) { recordingRef.current=details; setRecording(details); }}} : {})});
      if (turn !== generation.current) return;
      setRecordingIssue(response.issue);
      if (debug && !response.diagnostics) setRecording({...recordingRef.current ?? {microphone:"Unavailable",sampleRate:null,durationMs:0,peakRms:0,averageRms:0,silenceStopped:false,silenceStoppedAtMs:null,wavBytes:0,httpStatus:null,error:""},transcript:response.text,source:response.source});
      if (followUp) { dispatch({type:"FOLLOWUP_HEARD",text:response.text,now:Date.now(),lang}); void speak(t.praise); }
      else { dispatch({type:"TRANSCRIBING"}); dispatch({type:"HEARD",text:response.text,source:response.source,now:response.speechEndedAt ?? Date.now(),receivedAt:Date.now(),lang}); if (flow.retries >= 1 && (response.text.trim().length < 3 || extractAnswer(response.text,q,lang).value === null)) void speak(t.teacherWillCheck); }
    } catch (error) {
      if (turn !== generation.current) return;
      if (debug) setRecording({...recordingRef.current ?? {microphone:"Unavailable",sampleRate:null,durationMs:0,peakRms:0,averageRms:0,silenceStopped:false,silenceStoppedAtMs:null,wavBytes:0,httpStatus:null,transcript:"",source:activeStt.current?.source ?? "unsupported"},error:recordingRef.current?.error || (error instanceof Error ? error.message : "Recording failed")});
      setDemo(true); setAvailable(false);
      dispatch({type:"VOICE_ERROR",denied:error instanceof Error && /permission|not.allowed/i.test(error.message)});
    } finally { if (followUp && turn === generation.current) setFollowListening(false); }
  }
  async function confirm() {
    if (tapLock.current) return; tapLock.current=true;
    const turn=generation.current; dispatch({type:"YES"});
    const outcome=await studentDiagnosis(q,flow.transcript,lang); if (turn !== generation.current) return;
    dispatch({type:"DIAGNOSED",...outcome,now:Date.now()});
    if (outcome.diagnosis.confidence < 0.6 || outcome.diagnosis.misconception === "needs_review") { const source=await speak(t.teacherWillCheck); setLastTtsSource(source); return; }
    const source=await speak(outcome.diagnosis.follow_up_question); setLastTtsSource(source);
    if (turn !== generation.current) return;
    dispatch({type:"FOLLOWUP_READY"});
    if (!demo && available) void listen(true);
  }
  function sample(text:string) {
    if (tapLock.current) return; tapLock.current=true;
    setRecordingIssue(undefined);
    if (flow.stage === "followUpListening") { demoFollowUp.current=true; dispatch({type:"FOLLOWUP_HEARD",text,now:Date.now(),lang}); void speak(t.praise); return; }
    if (flow.stage === "error") dispatch({type:"RETRY"});
    dispatch({type:"LISTEN"}); dispatch({type:"HEARD",text,source:"demo",now:Date.now(),lang}); if (flow.retries >= 1 && (text.trim().length < 3 || extractAnswer(text,q,lang).value === null)) void speak(t.teacherWillCheck);
  }
  function next() {
    if (!flow.result || tapLock.current) return; tapLock.current=true;
    demoFollowUp.current=false;
    dispatch({type:"NEXT"});
    if (flow.index + 1 < questions.length) void speak(questions[flow.index+1][lang]);
  }
  function reset() { generation.current++; activeStt.current?.cancel(); activeTts.current?.cancel(); studentId.current=nextStudentId(); demoFollowUp.current=false; if (presenterInput) { setPresenterInput(false); setDemo(!available); } dispatch({type:"RESET"}); }
  commandRef.current=(data)=>{
    if (data.action === "lang" && (data.value === "hi" || data.value === "en")) changeLang(data.value);
    if (data.action === "case" && ["14 ji","24 ji","26 ji",""].includes(data.value ?? "invalid")) {
      generation.current++; activeStt.current?.cancel(); activeTts.current?.cancel(); tapLock.current=false; demoFollowUp.current=false; studentId.current=nextStudentId(); setDemo(true); setPresenterInput(true); setPendingSample(data.value ?? ""); setPendingCount(data.value === "" ? 2 : 1); dispatch({type:"RESET"}); dispatch({type:"START"});
    }
    if (data.action === "followup" && flow.stage === "followUpListening") { tapLock.current=false; sample(`${q.correct} ji`); }
  };
  sampleRef.current=sample;
  useEffect(()=>{ if (pendingSample !== null && pendingCount > 0 && flow.stage === "askingQuestion" && flow.index === 0) { sampleRef.current(pendingSample); setPendingCount(n=>n-1); if (pendingCount === 1) setPendingSample(null); } },[pendingSample,pendingCount,flow.stage,flow.index]);
  const busy=["listening","transcribing","diagnosing","followUpSpeaking"].includes(flow.stage) || followListening;
  const canSample=demo && ["askingQuestion","error","followUpListening"].includes(flow.stage);
  const last=flow.result ?? flow.results.at(-1);
  const sampleOptions = [[t.correct,`${q.correct} ji`],[t.borrowing,`${forgotToReduceTens(q)} ji`],[t.reversed,`${reversedColumns(q)} ji`],[t.noisy,"hmm"],[t.empty,""]] as const;
  return <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col bg-amber-50 px-5 py-5 text-slate-950 sm:px-8">
    <header className={`flex flex-wrap items-center gap-3 ${flow.stage === "idle" ? "justify-end" : "justify-between"}`}>{flow.stage !== "idle" && <span className="text-lg font-black tracking-tight">BolKeSeekho</span>}<LanguageSwitcher lang={lang} onChange={changeLang} disabled={busy}/></header>
    {flow.stage === "idle" ? <section className="flex flex-1 flex-col items-center justify-center gap-8 text-center"><div aria-hidden="true" className="text-7xl">✦</div><h1 className="text-4xl font-black">BolKeSeekho</h1><button onClick={start} className={`${button} w-full bg-blue-800 text-2xl text-white shadow-lg`}>{t.start}</button></section> : flow.stage === "finished" ? <section className="flex flex-1 flex-col items-center justify-center gap-8 text-center"><div aria-label={`${t.stars}: ${flow.results.length}`} className="text-5xl text-amber-700">{"★".repeat(flow.results.length)}</div><h1 className="text-4xl font-black">{t.finished}</h1><button onClick={reset} className={`${button} w-full bg-blue-800 text-white`}>{t.newChild}</button></section> : <section className="flex flex-1 flex-col items-center gap-5 pt-6">
      <div className="flex gap-3" aria-label={`${t.progress} ${flow.index+1} / ${questions.length}`}>{questions.map((item,i)=><span key={item.id} aria-hidden="true" className={`h-4 w-4 rounded-full ${i <= flow.index ? "bg-blue-800" : "bg-slate-300"}`} />)}</div>
      <div className="flex w-full items-center justify-center gap-3"><h1 className="text-center text-5xl font-black tracking-tight sm:text-6xl">{q.a} − {q.b}</h1><button onClick={()=>void speak(q[lang])} disabled={busy} aria-label={t.replay} className={`${button} min-w-16 border-2 border-slate-900 bg-white text-2xl disabled:opacity-100`}>🔊</button></div>
      {flow.stage === "confirming" ? <div className="flex w-full flex-1 flex-col items-center justify-center gap-6"><p className="text-center text-3xl font-bold">{t.confirm.replace("{n}",String(flow.answer))}</p><div className="grid w-full grid-cols-2 gap-4"><button onClick={()=>void confirm()} className={`${button} bg-green-800 text-white`}>{t.yes}</button><button onClick={()=>{ if (tapLock.current) return; tapLock.current=true; if (flow.noCount >= 1) void speak(t.teacherWillCheck); dispatch({type:"NO",now:Date.now()}); }} className={`${button} border-2 border-slate-900 bg-white`}>{t.no}</button></div></div> : flow.stage === "showingResult" ? <div className="flex w-full flex-1 flex-col items-center justify-center gap-8"><p role="status" className="text-center text-3xl font-black">{flow.result?.diagnosis.misconception === "needs_review" ? t.teacherWillCheck : t.praise}</p><button onClick={()=>{ setLastTtsSource(ttsSource); next(); }} className={`${button} w-full bg-blue-800 text-white`}>{t.next}</button></div> : <div className="flex w-full flex-1 flex-col items-center justify-center gap-5">
        {flow.notice && <p role="status" className="text-center text-xl font-bold text-red-800">{flow.notice === "retry" ? retryMessage(lang,recordingIssue) : flow.notice === "ambiguous" ? t.sayAnswer : flow.notice === "micDenied" ? t.micDenied : t.voiceUnavailable}</p>}
        {(flow.notice === "micDenied" || flow.notice === "voiceUnavailable" || available === false) && <p className="text-center text-lg font-semibold">{lang === "hi" ? "ब्राउज़र के लॉक चिन्ह से माइक की अनुमति दें या डेमो चुनें।" : lang === "gu" ? "બ્રાઉઝરના લોક ચિહ્નથી માઇક્રોફોનની મંજૂરી આપો અથવા ડેમો પસંદ કરો." : "Use the browser lock icon to allow the microphone, or choose a demo."}</p>}
        {flow.stage === "followUpListening" && <p className="text-center text-xl font-bold">{flow.result?.diagnosis.follow_up_question}</p>}
        {busy ? <div role="status" className="flex flex-col items-center gap-5"><span aria-hidden="true" className={`grid h-28 w-28 place-items-center rounded-full bg-blue-800 text-5xl text-white ${flow.stage === "listening" || followListening ? "motion-safe:animate-pulse" : "motion-safe:animate-spin"}`}>{flow.stage === "listening" || followListening ? "🎙" : "◌"}</span><span className="text-2xl font-bold">{flow.stage === "listening" || followListening ? t.listening : t.thinking}</span></div> : <button onClick={()=>void listen(flow.stage === "followUpListening")} disabled={demo || available === false} aria-label={flow.stage === "followUpListening" ? t.followUp : t.listen} className={`${button} grid min-h-28 min-w-28 place-items-center rounded-full bg-blue-800 text-5xl text-white shadow-lg disabled:bg-slate-700`}>🎙</button>}
        {!busy && <p className="text-lg font-bold">{flow.stage === "followUpListening" ? t.followUp : t.listen}</p>}
        {!busy && !demo && <button onClick={()=>setDemo(true)} className={`${button} border-2 border-slate-900 bg-white text-base`}>{t.demo}</button>}
        {!busy && demo && available && <button onClick={()=>setDemo(false)} className={`${button} border-2 border-slate-900 bg-white text-base`}>{t.useMic}</button>}
        {canSample && (!presenterInput || flow.index > 0) && <div className="w-full"><h2 className="text-center text-lg font-black">{t.demo} · {t.demoNote}</h2><div className="mt-3 grid grid-cols-2 gap-3">{sampleOptions.map(([label,value])=><button key={label} onClick={()=>sample(value)} className={`${button} border-2 border-slate-800 bg-white text-base`}>{label}</button>)}</div></div>}
      </div>}
    </section>}
    <footer className="pt-3 text-center text-sm font-semibold text-slate-700">{t.audioNote}{debug && <div className="mt-3 rounded-xl border-2 border-slate-700 bg-white p-3 text-left text-sm" aria-label="Recording debug"><strong>Recording debug</strong>{(flow.stage === "listening" || followListening) && <div><span>Mic level</span><div role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.round(micLevel*1000))} className="h-4 w-full bg-slate-200"><div className="h-full bg-green-700" style={{width:`${Math.min(100,micLevel*1000)}%`}} /></div></div>}{recording ? <dl className="break-words"><div>Microphone: {recording.microphone || "—"}</div><div>Sample rate: {recording.sampleRate ?? "—"} Hz</div><div>Duration: {recording.durationMs} ms</div><div>Peak / average RMS: {recording.peakRms.toFixed(5)} / {recording.averageRms.toFixed(5)}</div><div>Silence stop: {recording.silenceStopped ? `yes, ${recording.silenceStoppedAtMs} ms` : "no"}</div><div>WAV: {recording.wavBytes} bytes</div><div>STT HTTP: {recording.httpStatus ?? "—"}</div><div>Transcript: {recording.transcript || "—"}</div><div>Error: {recording.error || "—"}</div><div>Source: {recording.source}</div></dl> : <p>No recording yet.</p>}{last && <p>stt: {last.sttSource || "none"} · tts: {lastTtsSource} · provider: {last.provider} · latencyMs: {last.latencyMs}</p>}</div>}</footer>
  </main>;
}
