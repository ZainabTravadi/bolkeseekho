import type { TtsAdapter } from "./types";
export class MockTts implements TtsAdapter {
  spoken: string[] = [];
  async speak(text:string) { this.spoken.push(text); }
  cancel() {}
}
