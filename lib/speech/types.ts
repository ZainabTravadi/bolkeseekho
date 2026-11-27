import type { Lang } from "../types";
export type ListenOptions = { lang: Lang; maxMs?: number; silenceMs?: number };
export interface SttAdapter { isAvailable(): boolean; listen(opts: ListenOptions): Promise<{text:string; source:string; speechEndedAt?:number}>; cancel(): void }
export interface TtsAdapter { speak(text:string, lang:Lang): Promise<void>; cancel(): void }
export class FallbackError extends Error { constructor(message = "Voice service unavailable") { super(message); this.name = "FallbackError"; } }
