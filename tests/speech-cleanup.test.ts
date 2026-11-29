import { afterEach, expect, it, vi } from "vitest";
import { BrowserStt } from "../lib/speech/browserStt";

afterEach(()=>{ vi.useRealTimers(); vi.unstubAllGlobals(); });
it("clears recognition timers on cancellation even when the browser sends no end event", async ()=>{
  vi.useFakeTimers();
  class Recognition { lang=""; interimResults=false; continuous=false; onresult=null; onerror=null; onend=null; start() {} stop() {} abort() {} }
  vi.stubGlobal("window",{SpeechRecognition:Recognition});
  const stt=new BrowserStt();
  const pending=stt.listen({lang:"en"});
  expect(vi.getTimerCount()).toBe(2);
  stt.cancel();
  await expect(pending).rejects.toThrow("Cancelled");
  expect(vi.getTimerCount()).toBe(0);
});
