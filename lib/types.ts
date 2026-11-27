export const LABELS = ["borrowing", "place_value", "reversed_subtraction", "careless_slip", "language_issue", "mastered", "needs_review"] as const;
export type Label = (typeof LABELS)[number];
export type Lang = "hi" | "en" | "gu";
export type Diagnosis = { answer_correct: boolean; misconception: Label; confidence: number; evidence: string; follow_up_question: string; teacher_note: string };
