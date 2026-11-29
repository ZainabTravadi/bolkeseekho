import type { Lang } from "../types";
export type RecordingIssue = "no_sound" | "quiet" | "unrecognized";
export type RecordingDiagnostics = { microphone:string; sampleRate:number|null; durationMs:number; peakRms:number; averageRms:number; silenceStopped:boolean; silenceStoppedAtMs:number|null; wavBytes:number; httpStatus:number|null; transcript:string; error:string; source:string };
export type ListenOptions = { lang: Lang; maxMs?: number; silenceMs?: number; onLevel?:(level:number)=>void; onDiagnostics?:(details:RecordingDiagnostics)=>void };
export type SttResult = {text:string; source:string; speechEndedAt?:number; issue?:RecordingIssue; diagnostics?:RecordingDiagnostics};
export interface SttAdapter { isAvailable(): boolean; listen(opts: ListenOptions): Promise<SttResult>; cancel(): void }
export interface TtsAdapter { speak(text:string, lang:Lang): Promise<void>; cancel(): void }
export class FallbackError extends Error { constructor(message = "Voice service unavailable") { super(message); this.name = "FallbackError"; } }
