import type { Lang } from "../types";
import { FallbackError, type TtsAdapter } from "./types";
export class ServerTts implements TtsAdapter {
  private controller: AbortController | null = null; private audio: HTMLAudioElement | null = null;
  isAvailable() { return typeof window !== "undefined" && typeof Audio !== "undefined"; }
  cancel() { this.controller?.abort(); this.audio?.pause(); this.audio = null; }
  async speak(text:string,lang:Lang) {
    const controller = new AbortController(); this.controller = controller; let url: string | undefined;
    try {
      const response = await fetch("/api/tts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,lang}),signal:controller.signal});
      if (!response.ok) throw new FallbackError();
      url = URL.createObjectURL(await response.blob());
      const audio = new Audio(url); this.audio=audio;
      await new Promise<void>((resolve,reject) => {
        const abort = () => reject(new Error("Cancelled"));
        controller.signal.addEventListener("abort",abort,{once:true});
        audio.onended = () => { controller.signal.removeEventListener("abort",abort); resolve(); };
        audio.onerror = () => { controller.signal.removeEventListener("abort",abort); reject(new FallbackError()); };
        audio.play().catch(reject);
      });
    } catch { if (controller.signal.aborted) throw new Error("Cancelled"); throw new FallbackError(); }
    finally { if (url) URL.revokeObjectURL(url); this.audio=null; if (this.controller === controller) this.controller=null; }
  }
}
