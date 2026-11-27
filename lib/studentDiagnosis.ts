import { diagnose } from "./diagnose";
import { DiagnosisSchema } from "./schema";
import type { Question } from "./questions";
import type { Lang, Diagnosis } from "./types";

export async function studentDiagnosis(question:Question, transcript:string, lang:Lang):Promise<{diagnosis:Diagnosis; provider:"rules"|"sarvam"}> {
  try {
    const response=await fetch("/api/diagnose",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({questionId:question.id,transcript,lang}),signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error("Unavailable");
    const raw=await response.json(), parsed=DiagnosisSchema.safeParse(raw);
    if (!parsed.success || (raw.provider !== "rules" && raw.provider !== "sarvam")) throw new Error("Invalid diagnosis");
    const diagnosis=parsed.data;
    if (diagnosis.confidence < 0.6) diagnosis.misconception="needs_review";
    return {diagnosis,provider:raw.provider};
  } catch { return {diagnosis:await diagnose(question,transcript,{lang}),provider:"rules"}; }
}
