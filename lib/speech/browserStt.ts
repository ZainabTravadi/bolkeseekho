import type { SttAdapter, ListenOptions } from "./types";
type Recognition = { lang:string; interimResults:boolean; continuous:boolean; start():void; stop():void; abort():void; onresult: ((e: RecognitionEvent) => void) | null; onerror: ((e: {error:string}) => void) | null; onend: (() => void) | null };
type RecognitionEvent = { resultIndex:number; results: ArrayLike<{ isFinal:boolean; 0:{transcript:string} }> };
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const constructor = () => typeof window === "undefined" ? undefined : (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
export class BrowserStt implements SttAdapter {
  private current: Recognition | null = null;
  private finishCurrent: (() => void) | null = null;
  isAvailable() { return !!constructor(); }
  cancel() { try { this.current?.abort(); } catch { /* Some browsers reject a late abort. */ } finally { this.finishCurrent?.(); } }
  listen({lang, maxMs = 15000, silenceMs = 2000}: ListenOptions): Promise<{text:string; source:string; speechEndedAt?:number}> {
    const Constructor = constructor(); if (!Constructor) return Promise.reject(new Error("Speech recognition is unsupported"));
    return new Promise((resolve,reject) => {
      const rec = new Constructor(); this.current = rec; rec.lang = lang === "hi" ? "hi-IN" : lang === "gu" ? "gu-IN" : "en-IN"; rec.interimResults = true; rec.continuous = true;
      let text = "", settled = false; let silence: ReturnType<typeof setTimeout>;
      const finish = (error?: Error) => { if (settled) return; settled = true; clearTimeout(max); clearTimeout(silence); this.current = null; this.finishCurrent=null; if (error) reject(error); else resolve({text:text.trim(),source:"browser",speechEndedAt:Date.now()}); };
      this.finishCurrent=()=>finish(new Error("Cancelled"));
      const stop = () => { try { rec.stop(); } catch { finish(); } };
      const max = setTimeout(stop, Math.max(1,maxMs));
      const reset = () => { clearTimeout(silence); silence = setTimeout(stop, Math.max(1,silenceMs)); }; reset();
      rec.onresult = e => { text = Array.from(e.results).map(result => result[0].transcript).join(" "); reset(); };
      rec.onerror = e => finish(new Error(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Microphone permission denied" : `Speech recognition failed: ${e.error}`));
      rec.onend = () => finish();
      try { rec.start(); } catch { finish(new Error("Speech recognition could not start")); }
    });
  }
}
