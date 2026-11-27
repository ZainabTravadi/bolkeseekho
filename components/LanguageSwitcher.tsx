"use client";
import type { Lang } from "@/lib/types";
export const guEnabled = process.env.NEXT_PUBLIC_ENABLE_GU === "true";
export function LanguageSwitcher({lang,onChange,disabled=false}:{lang:Lang;onChange:(lang:Lang)=>void;disabled?:boolean}) {
  const languages: {id:Lang;label:string}[]=[{id:"hi",label:"हिन्दी"},{id:"en",label:"English"},...(guEnabled ? [{id:"gu" as const,label:"ગુજરાતી"}] : [])];
  return <div role="group" aria-label={lang === "hi" ? "भाषा" : lang === "gu" ? "ભાષા" : "Language"} className="flex flex-wrap gap-2">{languages.map(item=><button key={item.id} type="button" disabled={disabled} aria-pressed={lang === item.id} onClick={()=>onChange(item.id)} className={`min-h-16 rounded-xl border-2 border-slate-900 px-3 text-lg font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-100 ${lang === item.id ? "bg-slate-900 text-white" : "bg-white text-slate-950"}`}>{item.label}</button>)}</div>;
}
