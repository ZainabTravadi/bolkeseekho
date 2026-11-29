import { FallbackError, type ListenOptions, type RecordingDiagnostics, type SttAdapter, type SttResult } from "./types";
import { SilenceDetector, recordingIssue } from "./silence";

export function encodeWav(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2), view = new DataView(buffer);
  const write = (offset:number, text:string) => { for (let i=0; i<text.length; i++) view.setUint8(offset+i,text.charCodeAt(i)); };
  write(0,"RIFF"); view.setUint32(4,36+samples.length*2,true); write(8,"WAVE"); write(12,"fmt "); view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,sampleRate,true); view.setUint32(28,sampleRate*2,true); view.setUint16(32,2,true); view.setUint16(34,16,true); write(36,"data"); view.setUint32(40,samples.length*2,true);
  samples.forEach((sample,i) => { const v=Math.max(-1,Math.min(1,sample)); view.setInt16(44+i*2,v<0?v*32768:v*32767,true); });
  return new Blob([buffer],{type:"audio/wav"});
}
export class ServerStt implements SttAdapter {
  private controller: AbortController | null = null;
  isAvailable() { return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined" && typeof AudioContext !== "undefined" && typeof OfflineAudioContext !== "undefined"; }
  cancel() { this.controller?.abort(); }
  async listen({lang,maxMs=12000,onLevel,onDiagnostics}: ListenOptions):Promise<SttResult> {
    if (!this.isAvailable()) throw new FallbackError();
    const controller = new AbortController(); this.controller = controller;
    let stream: MediaStream | undefined, context: AudioContext | undefined;
    const details:RecordingDiagnostics={microphone:"",sampleRate:null,durationMs:0,peakRms:0,averageRms:0,silenceStopped:false,silenceStoppedAtMs:null,wavBytes:0,httpStatus:null,transcript:"",error:"",source:"sarvam"};
    const publish=()=>onDiagnostics?.({...details});
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      if (controller.signal.aborted) throw new Error("Cancelled");
      details.microphone=stream.getAudioTracks()[0]?.label || "Unknown microphone";
      context = new AudioContext(); await context.resume(); details.sampleRate=context.sampleRate; publish();
      if (controller.signal.aborted) throw new Error("Cancelled");
      const source = context.createMediaStreamSource(stream), analyser = context.createAnalyser(); analyser.fftSize = 2048; source.connect(analyser);
      const recorder = new MediaRecorder(stream); const chunks: BlobPart[] = []; let speechEndedAt=0;
      const blob = await new Promise<Blob>((resolve,reject) => {
        let stopped=false, pendingStop=false, grace:ReturnType<typeof setTimeout>|undefined, count=0, total=0; const started=Date.now(), data=new Float32Array(analyser.fftSize), detector=new SilenceDetector();
        const finishStop=()=>{ if (!stopped && recorder.state !== "inactive") { stopped=true; recorder.stop(); } };
        const requestStop=(silence:boolean)=>{ if (stopped || pendingStop) return; pendingStop=true; details.durationMs=Date.now()-started; details.silenceStopped=silence; details.silenceStoppedAtMs=silence ? details.durationMs : null; if (chunks.length) finishStop(); else { try { recorder.requestData(); } catch { /* Wait for a chunk or fail safely. */ } grace=setTimeout(()=>{ cleanup(); reject(new Error("No audio data captured")); },1000); } };
        const interval=setInterval(()=>{ analyser.getFloatTimeDomainData(data); let sum=0; for (const x of data) sum+=x*x; const rms=Math.sqrt(sum/data.length), elapsed=Date.now()-started; details.peakRms=Math.max(details.peakRms,rms); total+=rms; details.averageRms=total/++count; onLevel?.(rms); if (detector.update(rms,elapsed)) requestStop(true); },100);
        const max=setTimeout(()=>requestStop(false),Math.max(6000,Math.min(maxMs,12000)));
        const cleanup=()=>{clearInterval(interval);clearTimeout(max);clearTimeout(grace);controller.signal.removeEventListener("abort",abort);onLevel?.(0);};
        const abort=()=>{ if (recorder.state !== "inactive") { try { recorder.stop(); } catch {} } cleanup(); reject(new Error("Cancelled")); };
        controller.signal.addEventListener("abort",abort,{once:true});
        recorder.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); if (pendingStop) finishStop(); } };
        recorder.onerror = () => { cleanup(); reject(new Error("Recording failed")); };
        recorder.onstop = () => { speechEndedAt=Date.now(); details.durationMs ||= speechEndedAt-started; cleanup(); resolve(new Blob(chunks,{type:recorder.mimeType})); };
        try { recorder.start(250); } catch { cleanup(); reject(new Error("Recording failed")); }
      });
      if (!blob.size) throw new Error("No audio data captured");
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      if (controller.signal.aborted) throw new Error("Cancelled");
      if (!decoded.length || !decoded.duration) throw new Error("Empty decoded audio");
      const offline = new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000); const input = offline.createBufferSource(); input.buffer=decoded; input.connect(offline.destination); input.start();
      const rendered = await offline.startRendering();
      if (controller.signal.aborted) throw new Error("Cancelled");
      const samples=rendered.getChannelData(0); let peak=0; for (const sample of samples) peak=Math.max(peak,Math.abs(sample));
      const wav=encodeWav(samples); details.wavBytes=wav.size;
      if (!samples.length || peak < 0.0001) { details.error="No sound captured"; publish(); return {text:"",source:"sarvam",speechEndedAt,issue:"no_sound",diagnostics:details}; }
      publish();
      const form = new FormData(); form.set("audio",wav,"speech.wav"); form.set("lang",lang);
      const response = await fetch("/api/stt",{method:"POST",body:form,signal:controller.signal});
      details.httpStatus=response.status; publish();
      if (!response.ok) throw new FallbackError();
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("text" in result) || typeof result.text !== "string") throw new FallbackError();
      details.transcript=result.text; publish();
      return {text:result.text,source:"sarvam",speechEndedAt,issue:recordingIssue(details.peakRms,!!result.text.trim()) ?? undefined,diagnostics:details};
    } catch (error) { details.error=error instanceof Error ? error.message : "Recording failed"; publish(); if (controller.signal.aborted) throw new Error("Cancelled"); if (error instanceof DOMException && error.name === "NotAllowedError") throw new Error("Microphone permission denied"); throw new FallbackError(); }
    finally { stream?.getTracks().forEach(track => track.stop()); if (context) await context.close().catch(() => {}); if (this.controller === controller) this.controller = null; }
  }
}
