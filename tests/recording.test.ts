import { afterEach, describe, expect, it, vi } from "vitest";
import { SilenceDetector, recordingIssue } from "../lib/speech/silence";
import { encodeWav, ServerStt } from "../lib/speech/serverStt";
import { BrowserStt } from "../lib/speech/browserStt";
import { getStt, resetSpeechConfig } from "../lib/speech/factory";
import { retryMessage } from "../lib/speech/retryMessage";

afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();resetSpeechConfig();});
describe("microphone recording",()=>{
  it("never stops for silence before speech and waits 1.5 seconds after speech",()=>{
    const detector=new SilenceDetector();
    for (let time=0;time<=6000;time+=100) expect(detector.update(0.0002,time)).toBe(false);
    expect(detector.update(0.01,6100)).toBe(false);
    expect(detector.update(0.0002,7500)).toBe(false);
    expect(detector.update(0.0002,7600)).toBe(true);
  });
  it("adjusts the speech threshold to the ambient level with a sensible floor",()=>{
    const quiet=new SilenceDetector(); quiet.update(0.0001,100); quiet.update(0.0001,300); expect(quiet.threshold).toBe(0.003);
    const noisy=new SilenceDetector(); noisy.update(0.004,100); noisy.update(0.004,200); noisy.update(0.004,300); expect(noisy.threshold).toBeCloseTo(0.01);
    expect(noisy.update(0.009,500)).toBe(false); expect(noisy.update(0.009,7000)).toBe(false);
  });
  it("encodes non-silent samples in a 16 kHz mono WAV",async()=>{
    const wav=encodeWav(new Float32Array([0,0.5,-0.5])); const view=new DataView(await wav.arrayBuffer());
    expect(view.getUint32(24,true)).toBe(16000); expect(view.getUint16(22,true)).toBe(1); expect(view.getInt16(46,true)).toBeGreaterThan(16000); expect(view.getInt16(48,true)).toBeLessThan(-16000);
  });
  it("collects the final recorder chunk, resamples, and reports capture details",async()=>{
    vi.useFakeTimers();
    const track={label:"Test mic",stop:vi.fn()}; const close=vi.fn().mockResolvedValue(undefined); const resume=vi.fn().mockResolvedValue(undefined);
    const decode=vi.fn(async (buffer:ArrayBuffer)=>{expect([...new Uint8Array(buffer)]).toEqual([1,2]);return {length:100,duration:0.01};});
    const start=Date.now();
    class Context { sampleRate=48000; resume=resume; close=close; decodeAudioData=decode; createMediaStreamSource(){return {connect:vi.fn()};} createAnalyser(){return {fftSize:2048,getFloatTimeDomainData:(data:Float32Array)=>data.fill(Date.now()-start<300 ? 0.0001 : Date.now()-start<1000 ? 0.02 : 0.0001)};} }
    class Offline { destination={}; createBufferSource(){return {buffer:null,connect:vi.fn(),start:vi.fn()};} async startRendering(){return {getChannelData:()=>new Float32Array([0,0.5,-0.5])};} }
    class Recorder { state="inactive"; mimeType="audio/webm"; ondataavailable:((e:{data:Blob})=>void)|null=null; onstop:(()=>void)|null=null; onerror:(()=>void)|null=null; start(){this.state="recording";setTimeout(()=>this.ondataavailable?.({data:new Blob([new Uint8Array([1])])}),250);} stop(){this.state="inactive";this.ondataavailable?.({data:new Blob([new Uint8Array([2])])});this.onstop?.();} requestData(){} }
    vi.stubGlobal("window",{}); vi.stubGlobal("navigator",{mediaDevices:{getUserMedia:vi.fn().mockResolvedValue({getAudioTracks:()=>[track],getTracks:()=>[track]})}});
    vi.stubGlobal("AudioContext",Context); vi.stubGlobal("OfflineAudioContext",Offline); vi.stubGlobal("MediaRecorder",Recorder);
    const fetcher=vi.fn().mockResolvedValue(Response.json({text:"14"})); vi.stubGlobal("fetch",fetcher);
    const levels=vi.fn(), diagnostics=vi.fn(); const pending=new ServerStt().listen({lang:"en",onLevel:levels,onDiagnostics:diagnostics});
    await vi.advanceTimersByTimeAsync(3000); const result=await pending;
    expect(result).toMatchObject({text:"14",source:"sarvam",diagnostics:{microphone:"Test mic",sampleRate:48000,httpStatus:200,silenceStopped:true,wavBytes:50}});
    expect(resume).toHaveBeenCalledOnce(); expect(decode).toHaveBeenCalledOnce(); expect(track.stop).toHaveBeenCalledOnce(); expect(close).toHaveBeenCalledOnce(); expect(levels).toHaveBeenCalled(); expect(diagnostics).toHaveBeenCalled(); expect(fetcher).toHaveBeenCalledOnce();
  });
  it("tries browser recognition once when Sarvam returns no transcript",async()=>{
    vi.stubGlobal("navigator",{onLine:true}); vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({stt:"sarvam",tts:"browser"})));
    vi.spyOn(ServerStt.prototype,"isAvailable").mockReturnValue(true); vi.spyOn(BrowserStt.prototype,"isAvailable").mockReturnValue(true);
    vi.spyOn(ServerStt.prototype,"listen").mockResolvedValue({text:"",source:"sarvam",issue:"unrecognized"});
    const browser=vi.spyOn(BrowserStt.prototype,"listen").mockResolvedValue({text:"fourteen",source:"browser"});
    expect(await (await getStt("en")).listen({lang:"en"})).toMatchObject({text:"fourteen",source:"browser"}); expect(browser).toHaveBeenCalledOnce();
  });
  it("does not upload an effectively silent WAV",async()=>{
    vi.useFakeTimers();
    const track={label:"Silent mic",stop:vi.fn()};
    class Context { sampleRate=48000; async resume(){} async close(){} async decodeAudioData(){return {length:100,duration:0.01};} createMediaStreamSource(){return {connect:vi.fn()};} createAnalyser(){return {fftSize:2048,getFloatTimeDomainData:(data:Float32Array)=>data.fill(0)};} }
    class Offline { destination={}; createBufferSource(){return {buffer:null,connect:vi.fn(),start:vi.fn()};} async startRendering(){return {getChannelData:()=>new Float32Array(160)};} }
    class Recorder { state="inactive"; mimeType="audio/webm"; ondataavailable:((e:{data:Blob})=>void)|null=null; onstop:(()=>void)|null=null; onerror:(()=>void)|null=null; start(){this.state="recording";setTimeout(()=>this.ondataavailable?.({data:new Blob(["audio"])}),250);} stop(){this.state="inactive";this.onstop?.();} requestData(){} }
    vi.stubGlobal("window",{}); vi.stubGlobal("navigator",{mediaDevices:{getUserMedia:vi.fn().mockResolvedValue({getAudioTracks:()=>[track],getTracks:()=>[track]})}});
    vi.stubGlobal("AudioContext",Context); vi.stubGlobal("OfflineAudioContext",Offline); vi.stubGlobal("MediaRecorder",Recorder);
    const fetcher=vi.fn(); vi.stubGlobal("fetch",fetcher);
    const pending=new ServerStt().listen({lang:"en",maxMs:6000}); await vi.advanceTimersByTimeAsync(6100);
    expect(await pending).toMatchObject({issue:"no_sound",diagnostics:{error:"No sound captured",wavBytes:364}});
    expect(fetcher).not.toHaveBeenCalled(); expect(track.stop).toHaveBeenCalledOnce();
  });
  it("distinguishes silent, quiet and unclear recordings in Hindi and English",()=>{
    expect(recordingIssue(0,false)).toBe("no_sound"); expect(recordingIssue(0.001,false)).toBe("quiet"); expect(recordingIssue(0.02,false)).toBe("unrecognized");
    for (const lang of ["hi","en"] as const) expect(new Set([retryMessage(lang,"no_sound"),retryMessage(lang,"quiet"),retryMessage(lang,"unrecognized")]).size).toBe(3);
  });
});
