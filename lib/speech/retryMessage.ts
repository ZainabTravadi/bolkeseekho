import { copy } from "../i18n";
import type { Lang } from "../types";
import type { RecordingIssue } from "./types";

export function retryMessage(lang:Lang, issue?:RecordingIssue):string {
  if (issue === "quiet") return copy(lang).retry;
  if (issue === "no_sound") return lang === "hi" ? "माइक से कोई आवाज़ नहीं मिली।" : lang === "gu" ? "માઇક્રોફોનમાંથી અવાજ મળ્યો નથી." : "No sound detected from the microphone.";
  return lang === "hi" ? "समझ नहीं आया, कृपया फिर से बोलें।" : lang === "gu" ? "સમજાયું નહીં, ફરી કહો." : "I could not understand, please say it again.";
}
