import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppBoundary, Recovery } from "../components/AppBoundary";
import { flowReducer, initialFlow } from "../lib/flow";
import { strings, teacherCopy } from "../lib/i18n";
import { extractAnswer } from "../lib/parse";
import { questions } from "../lib/questions";
import { studentDiagnosis } from "../lib/studentDiagnosis";
import { withTimeout } from "../lib/speech/timeout";
import { guWords, guRoman } from "../lib/guNumbers";
import { getStt, getTts, resetSpeechConfig } from "../lib/speech/factory";
import { ServerStt } from "../lib/speech/serverStt";
import { BrowserStt } from "../lib/speech/browserStt";
import { ServerTts } from "../lib/speech/serverTts";
import { BrowserTts } from "../lib/speech/browserTts";

afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});
describe("resilience",()=>{
  it("returns to the same question when hidden and ignores duplicate transitions",()=>{
    let state=flowReducer(initialFlow,{type:"START"}); state=flowReducer(state,{type:"LISTEN"});
    expect(flowReducer(state,{type:"LISTEN"})).toBe(state);
    state=flowReducer(state,{type:"HIDDEN"}); expect(state.stage).toBe("askingQuestion"); expect(state.index).toBe(0);
    state=flowReducer(state,{type:"LISTEN"}); state=flowReducer(state,{type:"HEARD",text:"14 ji",source:"demo",now:1});
    state=flowReducer(state,{type:"YES"}); expect(flowReducer(state,{type:"YES"})).toBe(state);
    expect(flowReducer(state,{type:"HIDDEN"}).stage).toBe("askingQuestion");
  });
  it("times out and cancels a stalled operation",async()=>{
    vi.useFakeTimers(); const cancel=vi.fn(); const pending=withTimeout(new Promise(()=>{}),100,cancel); const check=expect(pending).rejects.toThrow("Timed out"); await vi.advanceTimersByTimeAsync(100); await check; expect(cancel).toHaveBeenCalledOnce();
  });
  it("uses local rules offline without fetch",async()=>{
    vi.stubGlobal("navigator",{onLine:false}); const fetcher=vi.fn(); vi.stubGlobal("fetch",fetcher);
    const result=await studentDiagnosis(questions[0],"24 ji","en"); expect(result.provider).toBe("rules"); expect(result.diagnosis.misconception).toBe("borrowing"); expect(fetcher).not.toHaveBeenCalled();
  });
  it("skips server speech after going offline",async()=>{
    resetSpeechConfig(); vi.stubGlobal("navigator",{onLine:true}); vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({stt:"sarvam",tts:"sarvam"})));
    vi.spyOn(ServerStt.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserStt.prototype,"isAvailable").mockReturnValue(true);
    const serverListen=vi.spyOn(ServerStt.prototype,"listen"); vi.spyOn(BrowserStt.prototype,"listen").mockResolvedValue({text:"hello",source:"browser"});
    vi.spyOn(ServerTts.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserTts.prototype,"isAvailable").mockReturnValue(true);
    const serverSpeak=vi.spyOn(ServerTts.prototype,"speak"); vi.spyOn(BrowserTts.prototype,"speak").mockResolvedValue();
    const stt=await getStt("en"), tts=await getTts("en"); vi.stubGlobal("navigator",{onLine:false});
    expect((await stt.listen({lang:"en"})).source).toBe("browser"); await tts.speak("hello","en"); expect(serverListen).not.toHaveBeenCalled(); expect(serverSpeak).not.toHaveBeenCalled(); vi.restoreAllMocks();
  });
  it("falls back to browser speech when the server listen hangs",async()=>{
    resetSpeechConfig(); vi.stubGlobal("navigator",{onLine:true}); vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({stt:"sarvam",tts:"sarvam"})));
    vi.spyOn(ServerStt.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserStt.prototype,"isAvailable").mockReturnValue(true);
    vi.spyOn(ServerStt.prototype,"listen").mockImplementation(()=>new Promise(()=>{})); const cancel=vi.spyOn(ServerStt.prototype,"cancel").mockImplementation(()=>{});
    vi.spyOn(BrowserStt.prototype,"listen").mockResolvedValue({text:"hello",source:"browser"});
    const stt=await getStt("en"); vi.useFakeTimers(); const pending=stt.listen({lang:"en",maxMs:1000}); await vi.advanceTimersByTimeAsync(19000);
    expect((await pending).source).toBe("browser"); expect(cancel).toHaveBeenCalledOnce();
  });
  it("renders a calm recovery screen",()=>{ expect(AppBoundary.getDerivedStateFromError()).toEqual({failed:true}); const boundary=new AppBoundary({children:null}); boundary.state={failed:true}; const html=renderToStaticMarkup(boundary.render() as React.ReactElement); expect(html).toContain("Try again"); expect(html).not.toContain("stack"); expect(renderToStaticMarkup(createElement(Recovery,{retry:()=>{}}))).toContain("Try again"); });
  it("keeps translation keys aligned",()=>{ expect(Object.keys(strings.gu).sort()).toEqual(Object.keys(strings.en).sort()); expect(Object.keys(teacherCopy.gu).sort()).toEqual(Object.keys(teacherCopy.en).sort()); expect(Object.keys(teacherCopy.gu.labels).sort()).toEqual(Object.keys(teacherCopy.en.labels).sort()); });
});
describe("Gujarati number parsing",()=>{
  it("has 100 entries in both lists",()=>{expect(guWords).toHaveLength(100);expect(guRoman).toHaveLength(100);});
  it("recognizes each listed Gujarati and Roman entry",()=>{ for (let n=0;n<100;n++) for (const word of [guWords[n],guRoman[n]]) expect(extractAnswer(word,questions[0],"gu").value,`${n}: ${word}`).toBe(n); });
  it.each([[14,"ચૌદ","chaud"],[24,"ચોવીસ","chovis"],[26,"છવ્વીસ","chhavis"],[28,"અઠ્ઠાવીસ","atthavis"],[34,"ચોત્રીસ","chotris"],[44,"ચુંમાલીસ","chumalis"],[46,"છેંતાલીસ","chhentalis"],[73,"તોતેર","toter"],[82,"બ્યાસી","byasi"]])("parses %i",(value,word,roman)=>{
    for (const input of [word,roman,String(value).replace(/\d/g,d=>String.fromCharCode(0x0ae6+Number(d)))]) expect(extractAnswer(input as string,questions[0],"gu").value).toBe(value);
  });
});
