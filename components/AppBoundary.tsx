"use client";
import React from "react";

export function Recovery({retry}:{retry:()=>void}) {
  let lang="en";
  if (typeof window !== "undefined") { try { lang=localStorage.getItem("bolkeseekho.lang") || document.documentElement.lang || "en"; } catch { /* Use English. */ } }
  return <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-amber-50 p-6 text-center text-slate-950"><h1 className="text-3xl font-bold">{lang === "hi" ? "कुछ ठीक नहीं हुआ" : lang === "gu" ? "કંઈક ખોટું થયું" : "Something went wrong"}</h1><p className="text-lg">{lang === "hi" ? "कोई बात नहीं, फिर से कोशिश करें।" : lang === "gu" ? "કંઈ વાંધો નહીં, ફરી પ્રયાસ કરો." : "It’s okay. Please try again."}</p><button className="min-h-16 rounded-xl bg-blue-800 px-8 text-xl font-bold text-white focus-visible:outline-4 focus-visible:outline-offset-4" onClick={retry}>{lang === "hi" ? "फिर कोशिश करें" : lang === "gu" ? "ફરી પ્રયાસ કરો" : "Try again"}</button></main>;
}
export class AppBoundary extends React.Component<{children:React.ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() { return this.state.failed ? <Recovery retry={()=>this.setState({failed:false})}/> : this.props.children; }
}
