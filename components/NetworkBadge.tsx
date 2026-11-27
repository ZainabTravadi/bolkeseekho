"use client";
import { useEffect, useState } from "react";
export default function NetworkBadge() {
  const [offline,setOffline]=useState(false), [lang,setLang]=useState("en");
  useEffect(()=>{ const update=()=>{setOffline(!navigator.onLine); try {setLang(localStorage.getItem("bolkeseekho.lang") || document.documentElement.lang || "en");} catch { /* English fallback. */ }}; update(); window.addEventListener("online",update); window.addEventListener("offline",update); window.addEventListener("bolkeseekho-language",update); return ()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update);window.removeEventListener("bolkeseekho-language",update);}; },[]);
  return offline ? <div role="status" className="bg-amber-200 px-4 py-2 text-center text-lg font-bold text-slate-950">{lang === "hi" ? "इंटरनेट नहीं है" : lang === "gu" ? "ઇન્ટરનેટ નથી" : "You’re offline"}</div> : null;
}
