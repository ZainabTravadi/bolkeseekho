import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as config } from "../app/api/config/route";
import { POST as stt } from "../app/api/stt/route";
import { POST as tts } from "../app/api/tts/route";
import { POST as diagnose } from "../app/api/diagnose/route";
import { resetRateLimit } from "../lib/speech/rateLimit";
import { encodeWav } from "../lib/speech/serverStt";
import { BrowserStt } from "../lib/speech/browserStt";
import { BrowserTts } from "../lib/speech/browserTts";
import { ServerStt } from "../lib/speech/serverStt";
import { ServerTts } from "../lib/speech/serverTts";
import { FallbackError } from "../lib/speech/types";
import { getStt, getTts, resetSpeechConfig } from "../lib/speech/factory";

const jsonRequest = (path:string, body:unknown) => new Request(`http://localhost/api/${path}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const wavRequest = (audio:Blob) => { const form = new FormData(); form.set("audio",audio,"sample.wav"); form.set("lang","hi"); return new Request("http://localhost/api/stt",{method:"POST",body:form}); };
const refinement = {answer_correct:false,misconception:"place_value",confidence:0.8,evidence:"73",follow_up_question:"What are the tens?",teacher_note:"Review tens."};
const chat = (content:string) => new Response(JSON.stringify({choices:[{message:{content}}]}),{status:200});
beforeEach(() => { delete process.env.SARVAM_API_KEY; delete process.env.DIAGNOSE_PROVIDER; resetRateLimit(); resetSpeechConfig(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); delete process.env.SARVAM_API_KEY; delete process.env.DIAGNOSE_PROVIDER; });

describe("capabilities", () => {
  it("reports keyless and configured modes without a key", async () => {
    expect(await (await config()).json()).toEqual({stt:"browser",tts:"browser",diagnose:"rules",languages:["hi","en"]});
    process.env.SARVAM_API_KEY="test-secret"; process.env.DIAGNOSE_PROVIDER="sarvam";
    const response = JSON.stringify(await (await config()).json()); expect(response).not.toContain("test-secret"); expect(JSON.parse(response)).toEqual({stt:"sarvam",tts:"sarvam",diagnose:"sarvam",languages:["hi","en"]});
  });
});
describe("speech routes", () => {
  it("returns browser fallback with no key", async () => {
    expect((await stt(wavRequest(encodeWav(new Float32Array(1))))).status).toBe(501);
    const response=await tts(jsonRequest("tts",{text:"hello",lang:"en"})); expect(response.status).toBe(501); expect(await response.json()).toEqual({fallback:"browser"});
  });
  it("rejects oversized, too long, and non-audio uploads", async () => {
    process.env.SARVAM_API_KEY="test-secret";
    expect((await stt(wavRequest(new Blob([new Uint8Array(2*1024*1024+1)],{type:"audio/wav"})))).status).toBe(413);
    const long=await stt(wavRequest(encodeWav(new Float32Array(31*8000),8000))); expect(long.status).toBe(400); expect((await long.json()).error).toContain("30 seconds");
    expect((await stt(wavRequest(new Blob(["x"],{type:"text/plain"})))).status).toBe(400);
  });
  it("transcribes using codemix", async () => {
    process.env.SARVAM_API_KEY="test-secret";
    const fetcher=vi.fn().mockResolvedValue(Response.json({transcript:"fourteen",language_code:"en-IN"})); vi.stubGlobal("fetch",fetcher);
    const response=await stt(wavRequest(encodeWav(new Float32Array(1600))));
    expect(response.status).toBe(200); expect(await response.json()).toEqual({text:"fourteen",languageCode:"en-IN",source:"sarvam"});
    const options=fetcher.mock.calls[0][1]; expect(options.body.get("mode")).toBe("codemix"); expect(options.headers["api-subscription-key"]).toBe("test-secret");
  });
  it("validates TTS and returns decoded audio", async () => {
    process.env.SARVAM_API_KEY="test-secret"; const fetcher=vi.fn().mockResolvedValue(Response.json({audios:["AQID"]})); vi.stubGlobal("fetch",fetcher);
    expect((await tts(jsonRequest("tts",{text:"x".repeat(301),lang:"hi"}))).status).toBe(400);
    const response=await tts(jsonRequest("tts",{text:"hello",lang:"en"})); expect(response.status).toBe(200); expect(response.headers.get("content-type")).toBe("audio/wav"); expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1,2,3]);
  });
});
describe("diagnosis route", () => {
  const req = (transcript:string,questionId="52-38") => jsonRequest("diagnose",{questionId,transcript,lang:"en"});
  it("runs rules and validates input", async () => {
    const d=await (await diagnose(req("24"))).json(); expect(d.provider).toBe("rules"); expect(d.misconception).toBe("borrowing");
    expect((await diagnose(req("24","unknown"))).status).toBe(400); expect((await diagnose(req("x".repeat(501)))).status).toBe(400);
  });
  it("uses a valid refinement only for eligible results", async () => {
    process.env.SARVAM_API_KEY="test-secret"; process.env.DIAGNOSE_PROVIDER="sarvam";
    const fetcher=vi.fn().mockResolvedValue(chat(JSON.stringify(refinement))); vi.stubGlobal("fetch",fetcher);
    const result=await (await diagnose(req("73"))).json(); expect(result.provider).toBe("sarvam"); expect(result.misconception).toBe("place_value");
    const signature=await (await diagnose(req("24"))).json(); expect(signature.provider).toBe("rules"); expect(signature.misconception).toBe("borrowing"); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it.each(["invalid", "timeout", "unsure"])("falls back on %s", async mode => {
    process.env.SARVAM_API_KEY="test-secret"; process.env.DIAGNOSE_PROVIDER="sarvam";
    const fetcher=mode === "timeout" ? vi.fn().mockRejectedValue(new DOMException("timeout","TimeoutError")) : vi.fn().mockResolvedValue(chat(mode === "invalid" ? "not json" : JSON.stringify({...refinement,misconception:"needs_review"})));
    vi.stubGlobal("fetch",fetcher); const result=await (await diagnose(req("73"))).json(); expect(result.provider).toBe("rules"); expect(result.misconception).toBe("needs_review");
  });
});
it("limits requests per IP across routes", async () => {
  for (let i=0;i<60;i++) expect((await tts(jsonRequest("tts",{}))).status).toBe(501);
  expect((await diagnose(jsonRequest("diagnose",{}))).status).toBe(429);
});
describe("factory", () => {
  it("falls back from server to browser and caches configuration", async () => {
    const fetcher=vi.fn().mockResolvedValue(Response.json({stt:"sarvam",tts:"sarvam"})); vi.stubGlobal("fetch",fetcher);
    vi.spyOn(ServerStt.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserStt.prototype,"isAvailable").mockReturnValue(true);
    vi.spyOn(ServerStt.prototype,"listen").mockRejectedValue(new FallbackError()); vi.spyOn(BrowserStt.prototype,"listen").mockResolvedValue({text:"hello",source:"browser"});
    vi.spyOn(ServerTts.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserTts.prototype,"isAvailable").mockReturnValue(true);
    vi.spyOn(ServerTts.prototype,"speak").mockRejectedValue(new FallbackError()); const speak=vi.spyOn(BrowserTts.prototype,"speak").mockResolvedValue();
    const sttChain=await getStt("en"), ttsChain=await getTts("en"); expect(await sttChain.listen({lang:"en"})).toEqual({text:"hello",source:"browser"}); await ttsChain.speak("hello","en"); expect(speak).toHaveBeenCalled(); expect(sttChain.source).toBe("browser"); expect(ttsChain.source).toBe("browser"); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("reports unavailable with no key and no microphone", async () => {
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({stt:"browser",tts:"browser"}))); vi.spyOn(BrowserStt.prototype,"isAvailable").mockReturnValue(false);
    const chain=await getStt("hi"); expect(chain.voiceAvailable).toBe(false); expect(chain.source).toBe("unsupported"); await expect(chain.listen({lang:"hi"})).rejects.toThrow("unsupported");
  });
});
