export class SilenceDetector {
  private ambient:number[]=[];
  private lastSpeech=0;
  private started=false;
  threshold=0.003;
  update(rms:number, elapsedMs:number):boolean {
    if (elapsedMs < 300) { this.ambient.push(rms); return false; }
    if (this.ambient.length) {
      const sorted=[...this.ambient].sort((a,b)=>a-b);
      this.threshold=Math.max(0.003,Math.min(0.04,sorted[Math.floor(sorted.length/2)]*2.5));
      this.ambient=[];
    }
    if (rms >= this.threshold) { this.started=true; this.lastSpeech=elapsedMs; }
    return this.started && elapsedMs-this.lastSpeech >= 1500;
  }
}
export const recordingIssue = (peakRms:number, hasTranscript:boolean):"no_sound"|"quiet"|"unrecognized"|null => hasTranscript ? null : peakRms < 0.0001 ? "no_sound" : peakRms < 0.003 ? "quiet" : "unrecognized";
