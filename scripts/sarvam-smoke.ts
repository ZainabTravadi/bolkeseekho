import { models } from "../lib/speech/server";

async function main() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) { console.log("No key: skipped"); return; }
  let audio: Blob | undefined;
  async function check(name:string, run:() => Promise<Response>, consume?:(r:Response) => Promise<boolean>) {
    const started = Date.now(); let status = "network error", pass = false;
    try { const response = await run(); status = String(response.status); pass = response.ok && (!consume || await consume(response)); } catch { /* Report only status and timing. */ }
    console.log(`${name}: ${pass ? "PASS" : "FAIL"} (HTTP ${status}, ${Date.now()-started}ms)`);
    if (!pass) process.exitCode = 1;
  }
  const headers = {"api-subscription-key":key,"content-type":"application/json"};
  await check("TTS", () => fetch("https://api.sarvam.ai/text-to-speech",{method:"POST",headers,body:JSON.stringify({text:"नमस्ते",language_code:"hi-IN",model:models().tts,output_audio_codec:"wav"}),signal:AbortSignal.timeout(10000)}), async r => {
    const data = await r.json(); if (typeof data?.audios?.[0] !== "string") return false; audio = new Blob([Buffer.from(data.audios[0],"base64")],{type:"audio/wav"}); return audio.size > 0;
  });
  await check("STT", async () => {
    if (!audio) throw new Error("TTS unavailable"); const form = new FormData(); form.set("file",audio,"speech.wav"); form.set("model",models().stt); form.set("language_code","hi-IN"); form.set("mode","codemix");
    return fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":key},body:form,signal:AbortSignal.timeout(15000)});
  },async r => typeof (await r.json())?.transcript === "string");
  await check("Chat", () => fetch("https://api.sarvam.ai/v2/chat/completions",{method:"POST",headers,body:JSON.stringify({model:models().chat,messages:[{role:"user",content:'Return only JSON: {"ok":true}'}]}),signal:AbortSignal.timeout(8000)}), async r => typeof (await r.json())?.choices?.[0]?.message?.content === "string");
}
main().catch(() => { console.error("Smoke test failed"); process.exitCode=1; });
