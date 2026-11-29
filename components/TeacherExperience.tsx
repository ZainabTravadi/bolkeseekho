"use client";

import { useEffect, useMemo, useState } from "react";
import { teacherCopy } from "@/lib/i18n";
import dynamic from "next/dynamic";
const TeacherDrawer = dynamic(() => import("./TeacherDrawer"), { ssr:false });
import { demoClass } from "@/lib/seed";
import { clearAll, listSessions, overrideLabel, subscribe } from "@/lib/store";
import { applyDemoOverride, exportLabelled, groupClass, impact, liveClass, PRIORITY, type ClassSession } from "@/lib/teacher";
import type { Label, Lang } from "@/lib/types";
import { guEnabled, LanguageSwitcher } from "./LanguageSwitcher";

const button="min-h-14 rounded-xl px-4 py-3 font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
const pct=(value:number|null) => value === null ? "n/a" : `${(value*100).toFixed(1)}%`;
export default function TeacherExperience() {
  const [lang,setLang]=useState<Lang>("hi"), [mode,setMode]=useState<"demo"|"live">("demo"), [live,setLive]=useState<ClassSession[]>([]), [demo,setDemo]=useState<ClassSession[]>([]);
  const [selected,setSelected]=useState<Label|null>(null), [confirmClear,setConfirmClear]=useState(false);
  const t=teacherCopy[lang];
  useEffect(()=>{
    try { const saved=localStorage.getItem("bolkeseekho.lang"); if (saved === "hi" || saved === "en" || (saved === "gu" && guEnabled)) setLang(saved); } catch { /* Default language remains available. */ }
    const sessions=liveClass(listSessions()); setLive(sessions); setMode(new URLSearchParams(location.search).get("presenter") === "1" || sessions.length ? "live" : "demo"); setDemo(demoClass());
    return subscribe(()=>setLive(liveClass(listSessions())));
  },[]);
  useEffect(()=>{ if (!selected) return; const key=(event:KeyboardEvent)=>{ if (event.key === "Escape") setSelected(null); }; window.addEventListener("keydown",key); return ()=>window.removeEventListener("keydown",key); },[selected]);
  useEffect(()=>{ document.documentElement.lang=lang; window.dispatchEvent(new Event("bolkeseekho-language")); },[lang]);
  const sessions=mode === "live" ? live : demo;
  const groups=useMemo(()=>groupClass(sessions),[sessions]), metrics=useMemo(()=>impact(live),[live]), labelled=useMemo(()=>exportLabelled(live),[live]);
  function changeLang(next:Lang) { setLang(next); document.documentElement.lang=next; try { localStorage.setItem("bolkeseekho.lang",next); window.dispatchEvent(new Event("bolkeseekho-language")); } catch { /* Selection stays in memory. */ } }
  useEffect(()=>{ if (window.parent === window || new URLSearchParams(location.search).get("presenter") !== "1") return; const receive=(event:MessageEvent)=>{ if (event.origin === location.origin && event.source === window.parent && event.data?.type === "bolke-presenter" && event.data.action === "lang" && (event.data.value === "hi" || event.data.value === "en")) { setLang(event.data.value); } }; window.addEventListener("message",receive); return ()=>window.removeEventListener("message",receive); },[]);
  useEffect(()=>{ if (window.parent === window || new URLSearchParams(location.search).get("presenter") !== "1") return; const key=(event:KeyboardEvent)=>{ if (!event.ctrlKey && !event.metaKey && !event.altKey && !/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement)?.tagName ?? "")) window.parent.postMessage({type:"bolke-shortcut",key:event.key},location.origin); }; window.addEventListener("keydown",key); return ()=>window.removeEventListener("keydown",key); },[]);
  function changeMode(next:"live"|"demo") { setMode(next); setSelected(null); setConfirmClear(false); }
  function setLabel(id:string,questionId:string,label:Label) { if (mode === "live") overrideLabel(id,questionId,label); else setDemo(current=>applyDemoOverride(current,id,questionId,label)); }
  function download() {
    if (!labelled.length) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(labelled,null,2)],{type:"application/json"}));
    const link=document.createElement("a"); link.href=url; link.download="bolkeseekho-labelled-answers.json"; link.click(); setTimeout(()=>URL.revokeObjectURL(url),0);
  }
  return <main className="min-h-[100dvh] bg-amber-50 text-slate-950"><div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-black">BolKeSeekho</p><h1 className="text-3xl font-black sm:text-4xl">{t.title}</h1></div><LanguageSwitcher lang={lang} onChange={changeLang}/></header>
    <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label={t.title}><button aria-pressed={mode === "demo"} onClick={()=>changeMode("demo")} className={`${button} border-2 border-blue-900 ${mode === "demo" ? "bg-blue-900 text-white" : "bg-white"}`}>{t.demo}</button><button aria-pressed={mode === "live"} onClick={()=>changeMode("live")} className={`${button} border-2 border-blue-900 ${mode === "live" ? "bg-blue-900 text-white" : "bg-white"}`}>{t.live}</button><span className="rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white">{mode === "demo" ? t.demo : t.live}</span></div>
    {mode === "demo" && <div role="status" className="mt-4 rounded-xl border-2 border-amber-800 bg-amber-100 p-4 font-bold text-amber-950">{t.demoBanner}</div>}
    <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-2xl font-black">{t.students}: {new Set(sessions.map(s=>s.id)).size}</h2><p className="max-w-xl text-sm font-semibold text-slate-700">{t.groupRule}</p></div><p className="mt-2 text-lg font-semibold">{lang === "hi" ? "ये संभावित कारण हैं; अंतिम निर्णय शिक्षक का है।" : lang === "gu" ? "આ સંભવિત કારણો છે; અંતિમ નિર્ણય શિક્ષકનો છે." : "These are likely reasons; the teacher has the final say."}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{PRIORITY.map(label=><button key={label} onClick={()=>setSelected(label)} className="min-h-32 rounded-2xl border-2 border-slate-800 bg-white p-5 text-left shadow-sm hover:bg-blue-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"><span className="flex items-start justify-between gap-3"><span className="text-xl font-black">{t.labels[label].name}</span><span className="rounded-full bg-blue-900 px-3 py-1 text-lg font-black text-white">{groups[label].length}</span></span><span className="mt-2 block text-base font-medium text-slate-700">{t.labels[label].meaning}</span></button>)}</div>
    <section className="mt-8 rounded-2xl border-2 border-slate-800 bg-white p-5"><h2 className="text-2xl font-black">{t.impact}</h2>{!live.length ? <p className="mt-3">{t.noLive}</p> : mode === "demo" ? <p className="mt-3">{t.switchLive}</p> : <><dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[[t.students,metrics.children],[t.answers,metrics.answers],[t.classified,pct(metrics.classified)],[t.reviewRate,pct(metrics.needsReview)],[t.improvedRate,`${pct(metrics.improved)} (n=${metrics.followUpCount})`],[t.median,metrics.medianLatencyMs === null ? "n/a" : `${metrics.medianLatencyMs} ms`],[t.agreement,`${pct(metrics.agreement)} (n=${metrics.labelledCount})`]].map(([name,value])=><div key={name} className="rounded-xl bg-slate-100 p-4"><dt className="font-semibold text-slate-700">{name}</dt><dd className="mt-1 text-2xl font-black">{value}</dd></div>)}</dl>{metrics.tooFew && <p className="mt-4 font-semibold text-amber-900">{t.tooFew} (n={metrics.labelledCount})</p>}</>}</section>
    {mode === "live" && <div className="mt-6 flex flex-wrap gap-3"><button onClick={download} disabled={!labelled.length} className={`${button} bg-blue-900 text-white disabled:bg-slate-500`}>{t.export}</button><button onClick={()=>setConfirmClear(true)} disabled={!live.length} className={`${button} border-2 border-red-800 bg-white text-red-900 disabled:opacity-100`}>{t.clear}</button>{!labelled.length && <span className="self-center text-sm">{t.noLabels}</span>}{confirmClear && <div role="alertdialog" aria-label={t.confirmClear} className="w-full rounded-xl border-2 border-red-800 bg-red-50 p-4"><p className="font-bold">{t.confirmClear}</p><div className="mt-3 flex flex-wrap gap-3"><button onClick={()=>{clearAll(); setConfirmClear(false); setSelected(null);}} className={`${button} bg-red-800 text-white`}>{t.confirm}</button><button onClick={()=>setConfirmClear(false)} className={`${button} border-2 border-slate-900 bg-white`}>{t.cancel}</button></div></div>}</div>}
    <p className="sticky bottom-0 mt-8 border-t-2 border-slate-300 bg-amber-50 py-4 text-sm font-semibold text-slate-700">{t.privacy}</p>
    {selected && <TeacherDrawer selected={selected} groups={groups} mode={mode} lang={lang} setSelected={setSelected} setLabel={setLabel} />}
  </div></main>;
}
