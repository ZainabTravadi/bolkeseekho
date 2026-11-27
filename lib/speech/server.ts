import type { Lang } from "../types";
const base = "https://api.sarvam.ai";
export const models = () => ({ stt: process.env.SARVAM_STT_MODEL || "saaras:v4", tts: process.env.SARVAM_TTS_MODEL || "bulbul:v4-flash", chat: process.env.SARVAM_CHAT_MODEL || "sarvam-105b" });
const key = () => { const value = process.env.SARVAM_API_KEY; if (!value) throw new Error("Unavailable"); return value; };
export async function sarvamStt(audio: Blob, lang: Lang) {
  const body = new FormData(); body.set("file", audio, "speech.wav"); body.set("language_code", lang === "hi" ? "hi-IN" : lang === "gu" ? "gu-IN" : "en-IN"); body.set("model", models().stt); body.set("mode", "codemix");
  const response = await fetch(`${base}/speech-to-text`, { method: "POST", headers: { "api-subscription-key": key() }, body, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("STT failed");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("transcript" in data) || typeof data.transcript !== "string") throw new Error("Invalid response");
  const languageCode = "language_code" in data && typeof data.language_code === "string" ? data.language_code : null;
  return { text: data.transcript, languageCode, source: "sarvam" as const };
}
export async function sarvamTts(text: string, lang: Lang) {
  const response = await fetch(`${base}/text-to-speech`, { method: "POST", headers: { "api-subscription-key": key(), "content-type": "application/json" }, body: JSON.stringify({ text, language_code: lang === "hi" ? "hi-IN" : lang === "gu" ? "gu-IN" : "en-IN", model: models().tts, output_audio_codec: "wav" }), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("TTS failed");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("audios" in data) || !Array.isArray(data.audios) || typeof data.audios[0] !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data.audios[0]) || !data.audios[0]) throw new Error("Invalid response");
  return Buffer.from(data.audios[0], "base64");
}
export async function sarvamChat(system: string, user: string) {
  const response = await fetch(`${base}/v2/chat/completions`, { method: "POST", headers: { "api-subscription-key": key(), "content-type": "application/json" }, body: JSON.stringify({ model: models().chat, messages: [{role:"system",content:system},{role:"user",content:user}], temperature: 0 }), signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Chat failed");
  const data = await response.json();
  const content: unknown = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Invalid response");
  return content;
}
