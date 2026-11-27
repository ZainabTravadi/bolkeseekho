import { z } from "zod";
import { rateLimit } from "@/lib/speech/rateLimit";
import { sarvamTts } from "@/lib/speech/server";
const input = z.object({ text:z.string().trim().min(1).max(300), lang:z.enum(["hi","en","gu"]) });
export async function POST(request: Request) {
  const limited = rateLimit(request); if (limited) return limited;
  if (!process.env.SARVAM_API_KEY) return Response.json({fallback:"browser"},{status:501});
  try {
    const body = input.safeParse(await request.json());
    if (!body.success) return Response.json({error:"Invalid text or language"},{status:400});
    const audio = await sarvamTts(body.data.text, body.data.lang);
    return new Response(new Uint8Array(audio), {headers:{"content-type":"audio/wav", "cache-control":"no-store"}});
  } catch { return Response.json({error:"Speech service unavailable"},{status:502}); }
}
