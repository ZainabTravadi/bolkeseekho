export const dynamic = "force-dynamic";
export async function GET() {
  const enabled = Boolean(process.env.SARVAM_API_KEY);
  return Response.json({ stt: enabled ? "sarvam" : "browser", tts: enabled ? "sarvam" : "browser", diagnose: enabled && process.env.DIAGNOSE_PROVIDER === "sarvam" ? "sarvam" : "rules", languages: ["hi", "en"] }, { headers: { "Cache-Control": "no-store" } });
}
