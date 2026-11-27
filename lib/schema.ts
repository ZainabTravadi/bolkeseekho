import { z } from "zod";
import { extractAnswer } from "./parse";
import type { Question } from "./questions";
import { LABELS, type Diagnosis, type Lang } from "./types";

export const DiagnosisSchema = z.object({
  answer_correct: z.boolean(), misconception: z.enum(LABELS), confidence: z.number().min(0).max(1), evidence: z.string(), follow_up_question: z.string(), teacher_note: z.string(),
});
export function parseDiagnosis(raw: unknown, question: Question, lang?:Lang): Diagnosis | null {
  try {
    let value: unknown = raw;
    if (typeof value === "string") {
      const cleaned = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      value = JSON.parse(cleaned);
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const object = value as Record<string, unknown>;
    if (typeof object.confidence !== "number" || !Number.isFinite(object.confidence)) return null;
    const result = DiagnosisSchema.safeParse({ ...object, confidence: Math.max(0, Math.min(1, object.confidence)) });
    if (!result.success) return null;
    const diagnosis = result.data;
    if (diagnosis.confidence < 0.6) diagnosis.misconception = "needs_review";
    const answer = extractAnswer(diagnosis.evidence, question,lang);
    if (answer.value !== null && !answer.ambiguous) diagnosis.answer_correct = answer.value === question.correct;
    return diagnosis;
  } catch { return null; }
}
