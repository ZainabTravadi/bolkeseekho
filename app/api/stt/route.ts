import { rateLimit } from "@/lib/speech/rateLimit";
import { sarvamStt } from "@/lib/speech/server";
import { wavDuration } from "@/lib/speech/wav";
export const runtime = "nodejs";
const MAX = 2 * 1024 * 1024;
export async function POST(request: Request) {
  const limited = rateLimit(request); if (limited) return limited;
  if (!process.env.SARVAM_API_KEY) return Response.json({ fallback: "browser" }, { status: 501 });
  try {
    const reader = request.body?.getReader(); if (!reader) return Response.json({ error: "Invalid audio" }, { status: 400 });
    const chunks: Uint8Array[] = []; let total = 0;
    while (true) { const {done,value} = await reader.read(); if (done) break; total += value.length; if (total > MAX + 16384) { await reader.cancel(); return Response.json({ error: "Audio exceeds 2 MB" }, { status: 413 }); } chunks.push(value); }
    const buffer = new Uint8Array(total); let offset = 0; for (const chunk of chunks) { buffer.set(chunk,offset); offset += chunk.length; }
    const form = await new Request(request.url, { method:"POST", headers:{ "content-type":request.headers.get("content-type") || "" }, body:buffer }).formData();
    const audio = form.get("audio"), lang = form.get("lang");
    if (!(audio instanceof Blob) || !audio.type.toLowerCase().startsWith("audio/") || (lang !== "hi" && lang !== "en" && lang !== "gu")) return Response.json({ error: "Invalid audio or language" }, {status:400});
    if (audio.size > MAX) return Response.json({error:"Audio exceeds 2 MB"},{status:413});
    const duration = wavDuration(new Uint8Array(await audio.arrayBuffer()));
    if (duration === null) return Response.json({error:"Please provide PCM WAV audio"},{status:400});
    if (duration > 30) return Response.json({error:"Audio exceeds 30 seconds"},{status:400});
    return Response.json(await sarvamStt(audio, lang));
  } catch { return Response.json({error:"Speech service unavailable"},{status:502}); }
}
