import type { Lang } from "../types";
import type { TtsAdapter } from "./types";
export class BrowserTts implements TtsAdapter {
  isAvailable() { return typeof window !== "undefined" && !!window.speechSynthesis && typeof SpeechSynthesisUtterance !== "undefined"; }
  cancel() { if (this.isAvailable()) window.speechSynthesis.cancel(); }
  speak(text:string, lang:Lang): Promise<void> {
    if (!this.isAvailable()) return Promise.reject(new Error("Speech synthesis is unsupported"));
    return new Promise((resolve,reject) => {
      const utterance = new SpeechSynthesisUtterance(text); const voices = window.speechSynthesis.getVoices();
      const desired = lang === "hi" ? "hi-IN" : lang === "gu" ? "gu-IN" : "en-IN";
      const voice = voices.find(v => v.lang.toLowerCase() === desired.toLowerCase()) || voices.find(v => v.lang.toLowerCase().startsWith(lang)) || voices.find(v => v.lang.toLowerCase().startsWith("en")) || voices[0];
      if (voice) utterance.voice = voice; utterance.lang = voice?.lang || desired; utterance.rate = 0.9;
      utterance.onend = () => resolve(); utterance.onerror = () => reject(new Error("Speech synthesis failed")); window.speechSynthesis.speak(utterance);
    });
  }
}
