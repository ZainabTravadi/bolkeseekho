import type { Lang } from "../types";
import { BrowserStt } from "./browserStt";
import { BrowserTts } from "./browserTts";
import { ServerStt } from "./serverStt";
import { ServerTts } from "./serverTts";
import { FallbackError, type ListenOptions, type SttAdapter, type TtsAdapter } from "./types";
import { isOffline, withTimeout } from "./timeout";
type Config = { stt:"sarvam"|"browser"; tts:"sarvam"|"browser" };
let cached: Promise<Config> | undefined;
function config(): Promise<Config> {
  if (isOffline()) return Promise.resolve({stt:"browser",tts:"browser"});
  return cached ??= withTimeout(fetch("/api/config"),5000).then(async r => { if (!r.ok) throw new Error(); const data = await r.json(); return {stt:data.stt === "sarvam" ? "sarvam" : "browser", tts:data.tts === "sarvam" ? "sarvam" : "browser"} as Config; }).catch(() => { cached=undefined; return {stt:"browser",tts:"browser"}; });
}
export function resetSpeechConfig() { cached = undefined; }
export async function getStt(lang:Lang): Promise<SttAdapter & {voiceAvailable:boolean; source:string}> {
  const preferred = (await config()).stt; const server = new ServerStt(), browser = new BrowserStt();
  const adapters = preferred === "sarvam" ? [server,browser] : [browser];
  let current: SttAdapter | undefined; let cancelled = false;
  const chain = {
    voiceAvailable: adapters.some(a => a.isAvailable()), source: adapters.find(a => a.isAvailable()) === server ? "sarvam" : browser.isAvailable() ? "browser" : "unsupported",
    isAvailable() { return this.voiceAvailable; },
    async listen(opts:ListenOptions) {
      cancelled = false;
      for (const adapter of adapters) {
        if ((adapter === server && isOffline()) || !adapter.isAvailable()) continue;
        current = adapter;
        try { const result = await withTimeout(adapter.listen({...opts,lang}),Math.max(1000,(opts.maxMs ?? 15000)+18000),()=>adapter.cancel()); chain.source = result.source; return result; }
        catch (error) { if (cancelled) throw error; if (adapter === browser && !(error instanceof FallbackError)) throw error; }
      }
      chain.source = "unsupported"; throw new Error("Speech recognition is unsupported");
    },
    cancel() { cancelled = true; current?.cancel(); },
  };
  return chain;
}
export async function getTts(lang:Lang): Promise<TtsAdapter & {voiceAvailable:boolean; source:string}> {
  const preferred = (await config()).tts; const server = new ServerTts(), browser = new BrowserTts();
  const adapters = preferred === "sarvam" ? [server,browser] : [browser]; let current: TtsAdapter | undefined; let cancelled = false;
  const chain = {
    voiceAvailable: adapters.some(a => a.isAvailable()), source: adapters.find(a => a.isAvailable()) === server ? "sarvam" : browser.isAvailable() ? "browser" : "unsupported",
    async speak(text:string) {
      cancelled = false;
      for (const adapter of adapters) {
        if ((adapter === server && isOffline()) || !adapter.isAvailable()) continue;
        current = adapter;
        try { await withTimeout(adapter.speak(text,lang),15000,()=>adapter.cancel()); chain.source = adapter === server ? "sarvam" : "browser"; return; }
        catch (error) { if (cancelled) throw error; if (adapter === browser && !(error instanceof FallbackError)) throw error; }
      }
      chain.source = "unsupported"; throw new Error("Speech synthesis is unsupported");
    },
    cancel() { cancelled = true; current?.cancel(); },
  };
  return chain;
}
