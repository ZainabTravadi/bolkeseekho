"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { copy } from "@/lib/i18n";
import { flowReducer, initialFlow } from "@/lib/flow";
import { forgotToReduceTens, questions, reversedColumns } from "@/lib/questions";
import { studentDiagnosis } from "@/lib/studentDiagnosis";
import { extractAnswer } from "@/lib/parse";
import { addSession, nextStudentId } from "@/lib/store";
import { getStt, getTts } from "@/lib/speech/factory";
import type { Lang } from "@/lib/types";

const button = "min-h-16 rounded-2xl px-6 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-blue-700";
export default function StudentExperience() {
  const [flow,dispatch]=useReducer(flowReducer,initialFlow);
  const [lang,setLang]=useState<Lang>("hi");
  const [demo,setDemo]=useState(false), [available,setAvailable]=useState<boolean|null>(null), [debug,setDebug]=useState(false), [offline,setOffline]=useState(false), [followListening,setFollowListening]=useState(false);
  const [ttsSource,setTtsSource]=useState("unsupported"), [lastTtsSource,setLastTtsSource]=useState("unsupported");
  const studentId=useRef<string|null>(null), generation=useRef(0), activeStt=useRef<Awaited<ReturnType<typeof getStt>>|null>(null), activeTts=useRef<Awaited<ReturnType<typeof getTts>>|null>(null);
  const q=questions[Math.min(flow.index,questions.length-1)], t=copy(lang);
  useEffect(() => {
    const runGeneration = generation;
    try { const saved=localStorage.getItem("bolkeseekho.lang"); if (saved === "hi" || saved === "en") setLang(saved); } catch { /* Defaults remain usable. */ }
    setDebug(new URLSearchParams(window.location.search).get("debug") === "1");
    const update=() => setOffline(!navigator.onLine); update(); window.addEventListener("online",update); window.addEventListener("offline",update);
    return () => { runGeneration.current++; activeStt.current?.cancel(); activeTts.current?.cancel(); window.removeEventListener("online",update); window.removeEventListener("offline",update); };
  },[]);
  useEffect(() => { let alive=true; getStt(lang).then(adapter => { if (alive) { setAvailable(adapter.voiceAvailable); if (!adapter.voiceAvailable) setDemo(true); } }); return () => { alive=false; }; },[lang]);
  const changeLang = () => { const next=lang === "hi" ? "en" : "hi"; setLang(next); try { localStorage.setItem("bolkeseekho.lang",next); } catch { /* Keep the current selection in memory. */ } };
  async function speak(text:string, selectedLang=lang) {
    try { const adapter=await getTts(selectedLang); activeTts.current=adapter; if (adapter.voiceAvailable) { await adapter.speak(text,selectedLang); setTtsSource(adapter.source); return adapter.source; } } catch { /* Visual flow remains available. */ }
    setTtsSource("unsupported"); return "unsupported";
  }
  function start() { studentId.current ??= nextStudentId(); dispatch({type:"START"}); void speak(q[lang]); }
  async function listen(followUp=false) {
    const turn=generation.current; if (!followUp) dispatch({type:"LISTEN"}); else setFollowListening(true);
    try {
      const adapter=await getStt(lang); activeStt.current=adapter;
      if (!adapter.voiceAvailable) throw new Error("unsupported");
      const response=await adapter.listen({lang});
      if (turn !== generation.current) return;
      if (followUp) { dispatch({type:"FOLLOWUP_HEARD",text:response.text,now:Date.now()}); void speak(t.praise); }
      else { dispatch({type:"TRANSCRIBING"}); dispatch({type:"HEARD",text:response.text,source:response.source,now:response.speechEndedAt ?? Date.now(),receivedAt:Date.now()}); if (flow.retries >= 1 && (response.text.trim().length < 3 || extractAnswer(response.text,q).value === null)) void speak(t.teacherWillCheck); }
    } catch (error) {
      if (turn !== generation.current) return;
      setDemo(true); setAvailable(false);
      dispatch({type:"VOICE_ERROR",denied:error instanceof Error && /permission|not.allowed/i.test(error.message)});
    } finally { if (followUp && turn === generation.current) setFollowListening(false); }
  }
  async function confirm() {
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
    if (flow.stage === "followUpListening") { dispatch({type:"FOLLOWUP_HEARD",text,now:Date.now()}); void speak(t.praise); return; }
    if (flow.stage === "error") dispatch({type:"RETRY"});
    dispatch({type:"LISTEN"}); dispatch({type:"HEARD",text,source:"demo",now:Date.now()}); if (flow.retries >= 1 && (text.trim().length < 3 || extractAnswer(text,q).value === null)) void speak(t.teacherWillCheck);
  }
  function next() {
    if (!flow.result) return;
    if (flow.index === questions.length-1 && studentId.current) addSession({id:studentId.current,lang,completedAt:new Date().toISOString(),results:[...flow.results,flow.result]});
    dispatch({type:"NEXT"});
    if (flow.index + 1 < questions.length) void speak(questions[flow.index+1][lang]);
  }
  function reset() { generation.current++; activeStt.current?.cancel(); activeTts.current?.cancel(); studentId.current=nextStudentId(); dispatch({type:"RESET"}); }
  const busy=["listening","transcribing","diagnosing","followUpSpeaking"].includes(flow.stage) || followListening;
  const canSample=demo && ["askingQuestion","error","followUpListening"].includes(flow.stage);
  const last=flow.result ?? flow.results.at(-1);
  const sampleOptions = [[t.correct,`${q.correct} ji`],[t.borrowing,`${forgotToReduceTens(q)} ji`],[t.reversed,`${reversedColumns(q)} ji`],[t.noisy,"hmm"],[t.empty,""]] as const;
  return <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col bg-amber-50 px-5 py-5 text-slate-950 sm:px-8">
    <header className="flex items-center justify-between gap-3"><span className="text-lg font-black tracking-tight">BolKeSeekho</span><button type="button" aria-label={t.language} disabled={busy} onClick={changeLang} className={`${button} border-2 border-slate-900 bg-white text-base disabled:opacity-50`}>{lang === "hi" ? "English" : "हिन्दी"}</button></header>
    {offline && <p role="status" className="mt-3 font-semibold text-red-800">{t.offline}</p>}
    {flow.stage === "idle" ? <section className="flex flex-1 flex-col items-center justify-center gap-8 text-center"><div aria-hidden="true" className="text-7xl">✦</div><h1 className="text-4xl font-black">BolKeSeekho</h1><button onClick={start} className={`${button} w-full bg-blue-800 text-2xl text-white shadow-lg`}>{t.start}</button><p className="text-base font-semibold text-slate-700">{t.audioNote}</p></section> : flow.stage === "finished" ? <section className="flex flex-1 flex-col items-center justify-center gap-8 text-center"><div aria-label={`${t.stars}: ${flow.results.length}`} className="text-5xl text-amber-700">{"★".repeat(flow.results.length)}</div><h1 className="text-4xl font-black">{t.finished}</h1><button onClick={reset} className={`${button} w-full bg-blue-800 text-white`}>{t.newChild}</button></section> : <section className="flex flex-1 flex-col items-center gap-5 pt-6">
      <div className="flex gap-3" aria-label={`${t.progress} ${flow.index+1} / ${questions.length}`}>{questions.map((item,i)=><span key={item.id} aria-hidden="true" className={`h-4 w-4 rounded-full ${i <= flow.index ? "bg-blue-800" : "bg-slate-300"}`} />)}</div>
      <div className="flex w-full items-center justify-center gap-3"><h1 className="text-center text-5xl font-black tracking-tight sm:text-6xl">{q.a} − {q.b}</h1><button onClick={()=>void speak(q[lang])} disabled={busy} aria-label={t.replay} className={`${button} min-w-16 border-2 border-slate-900 bg-white text-2xl disabled:opacity-50`}>🔊</button></div>
      {flow.stage === "confirming" ? <div className="flex w-full flex-1 flex-col items-center justify-center gap-6"><p className="text-center text-3xl font-bold">{t.confirm.replace("{n}",String(flow.answer))}</p><div className="grid w-full grid-cols-2 gap-4"><button onClick={()=>void confirm()} className={`${button} bg-green-800 text-white`}>{t.yes}</button><button onClick={()=>{ if (flow.noCount >= 1) void speak(t.teacherWillCheck); dispatch({type:"NO",now:Date.now()}); }} className={`${button} border-2 border-slate-900 bg-white`}>{t.no}</button></div></div> : flow.stage === "showingResult" ? <div className="flex w-full flex-1 flex-col items-center justify-center gap-8"><p role="status" className="text-center text-3xl font-black">{flow.result?.diagnosis.misconception === "needs_review" ? t.teacherWillCheck : t.praise}</p><button onClick={()=>{ setLastTtsSource(ttsSource); next(); }} className={`${button} w-full bg-blue-800 text-white`}>{t.next}</button></div> : <div className="flex w-full flex-1 flex-col items-center justify-center gap-5">
        {flow.notice && <p role="status" className="text-center text-xl font-bold text-red-800">{flow.notice === "retry" ? t.retry : flow.notice === "ambiguous" ? t.sayAnswer : flow.notice === "micDenied" ? t.micDenied : t.voiceUnavailable}</p>}
        {flow.stage === "followUpListening" && <p className="text-center text-xl font-bold">{flow.result?.diagnosis.follow_up_question}</p>}
        {busy ? <div role="status" className="flex flex-col items-center gap-5"><span aria-hidden="true" className={`grid h-28 w-28 place-items-center rounded-full bg-blue-800 text-5xl text-white ${flow.stage === "listening" || followListening ? "motion-safe:animate-pulse" : "motion-safe:animate-spin"}`}>{flow.stage === "listening" || followListening ? "🎙" : "◌"}</span><span className="text-2xl font-bold">{flow.stage === "listening" || followListening ? t.listening : t.thinking}</span></div> : <button onClick={()=>void listen(flow.stage === "followUpListening")} disabled={demo || available === false} aria-label={flow.stage === "followUpListening" ? t.followUp : t.listen} className={`${button} grid min-h-28 min-w-28 place-items-center rounded-full bg-blue-800 text-5xl text-white shadow-lg disabled:bg-slate-400`}>🎙</button>}
        {!busy && <p className="text-lg font-bold">{flow.stage === "followUpListening" ? t.followUp : t.listen}</p>}
        {!busy && !demo && <button onClick={()=>setDemo(true)} className={`${button} border-2 border-slate-900 bg-white text-base`}>{t.demo}</button>}
        {!busy && demo && available && <button onClick={()=>setDemo(false)} className={`${button} border-2 border-slate-900 bg-white text-base`}>{t.useMic}</button>}
        {canSample && <div className="w-full"><h2 className="text-center text-lg font-black">{t.demo} · {t.demoNote}</h2><div className="mt-3 grid grid-cols-2 gap-3">{sampleOptions.map(([label,value])=><button key={label} onClick={()=>sample(value)} className={`${button} border-2 border-slate-800 bg-white text-base`}>{label}</button>)}</div></div>}
      </div>}
    </section>}
    <footer className="pt-3 text-center text-sm font-semibold text-slate-700">{t.audioNote}{debug && last && <div className="mt-2 break-words text-xs">stt: {last.sttSource || "none"} · tts: {lastTtsSource} · provider: {last.provider} · latencyMs: {last.latencyMs}</div>}</footer>
  </main>;
}
