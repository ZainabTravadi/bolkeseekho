import { FallbackError, type ListenOptions, type SttAdapter } from "./types";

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
  async listen({lang,maxMs=12000,silenceMs=2000}: ListenOptions) {
    if (!this.isAvailable()) throw new FallbackError();
    const controller = new AbortController(); this.controller = controller;
    let stream: MediaStream | undefined, context: AudioContext | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (controller.signal.aborted) throw new Error("Cancelled");
      context = new AudioContext(); const source = context.createMediaStreamSource(stream), analyser = context.createAnalyser(); analyser.fftSize = 2048; source.connect(analyser);
      const recorder = new MediaRecorder(stream); const chunks: BlobPart[] = []; let speechEndedAt=0;
      const blob = await new Promise<Blob>((resolve,reject) => {
        let stopped = false, lastSound = Date.now(); const data = new Float32Array(analyser.fftSize);
        const stop = () => { if (!stopped) { stopped=true; if (recorder.state !== "inactive") recorder.stop(); } };
        const interval = setInterval(() => { analyser.getFloatTimeDomainData(data); let sum=0; for (const x of data) sum+=x*x; if (Math.sqrt(sum/data.length)>0.015) lastSound=Date.now(); if (Date.now()-lastSound >= silenceMs) stop(); },100);
        const max = setTimeout(stop,Math.max(1,Math.min(maxMs,12000)));
        const cleanup = () => { clearInterval(interval); clearTimeout(max); controller.signal.removeEventListener("abort",abort); };
        const abort = () => { stop(); cleanup(); reject(new Error("Cancelled")); };
        controller.signal.addEventListener("abort",abort,{once:true});
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.onerror = () => { cleanup(); reject(new Error("Recording failed")); };
        recorder.onstop = () => { speechEndedAt=Date.now(); cleanup(); resolve(new Blob(chunks,{type:recorder.mimeType})); };
        try { recorder.start(); } catch { cleanup(); reject(new Error("Recording failed")); }
      });
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      if (controller.signal.aborted) throw new Error("Cancelled");
      const offline = new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000); const input = offline.createBufferSource(); input.buffer=decoded; input.connect(offline.destination); input.start();
      const rendered = await offline.startRendering();
      const form = new FormData(); form.set("audio",encodeWav(rendered.getChannelData(0)),"speech.wav"); form.set("lang",lang);
      const response = await fetch("/api/stt",{method:"POST",body:form,signal:controller.signal});
      if (!response.ok) throw new FallbackError();
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("text" in result) || typeof result.text !== "string") throw new FallbackError();
      return {text:result.text,source:"sarvam",speechEndedAt};
    } catch (error) { if (controller.signal.aborted) throw new Error("Cancelled"); if (error instanceof DOMException && error.name === "NotAllowedError") throw new Error("Microphone permission denied"); throw new FallbackError(); }
    finally { stream?.getTracks().forEach(track => track.stop()); if (context) await context.close().catch(() => {}); if (this.controller === controller) this.controller = null; }
  }
}
