import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { diagnose } from "../lib/diagnose";
import { extractAnswer } from "../lib/parse";
import { forgotToReduceTens, questions, reversedColumns } from "../lib/questions";
import { parseDiagnosis } from "../lib/schema";

const q = questions[0];
describe("question signatures", () => {
  it("computes the requested table", () => expect(questions.map(x => [x.correct, forgotToReduceTens(x), reversedColumns(x)])).toEqual([[14,24,26],[34,44,46],[28,38,32],[22,32,38],[34,44,46]]));
});
describe("answer extraction", () => {
  it.each([[14,"fourteen","चौदह","chaudah"],[24,"twenty four","चौबीस","chaubis"],[26,"twenty-six","छब्बीस","chabbis"],[28,"twenty eight","अट्ठाईस","atthais"],[34,"thirty four","चौंतीस","chauntis"],[44,"forty four","चवालीस","chawalis"],[46,"forty six","छियालीस","chhiyalis"],[73,"seventy three","तिहत्तर","tihattar"],[82,"eighty two","बयासी","bayasi"]])("parses %i in three scripts", (n, en, hi, roman) => { for (const s of [en, hi, roman]) expect(extractAnswer(s as string, q)).toEqual({value:n, ambiguous:false}); });
  it("handles digits, cues, operands and ambiguity", () => {
    expect(extractAnswer("जवाब है १४", q).value).toBe(14);
    expect(extractAnswer("52 minus 38 answer is 14", q).value).toBe(14);
    expect(extractAnswer("52 38 14", q).value).toBe(14);
    expect(extractAnswer("52", q).value).toBe(52);
    expect(extractAnswer("14 or 24", q).ambiguous).toBe(true);
    expect(extractAnswer("24, 12 minus 8 is 4", q)).toEqual({value:24, ambiguous:false});
  });
});
describe("ordered diagnosis", () => {
  it.each([["", "needs_review",0.2],["?", "needs_review",0.2],["14 or 24","needs_review",0.4],["14 because I borrowed","mastered",0.9],["24","borrowing",0.8],["24 borrow","borrowing",0.9],["26","reversed_subtraction",0.8],["26 bigger","reversed_subtraction",0.9],["15","careless_slip",0.65],["41","careless_slip",0.65],["73 tens","place_value",0.6],["70","needs_review",0.3]])("diagnoses %s", async (text, label, confidence) => {
    const d = await diagnose(q, text as string, {lang:"en"}); expect(d.misconception).toBe(label); expect(d.confidence).toBe(confidence); expect(d.answer_correct).toBe(label === "mastered"); expect(d.follow_up_question.match(/\?/g)).toHaveLength(1);
  });
  it("returns Hindi and trims evidence", async () => { const d = await diagnose(q, `24 ${"x".repeat(150)}`, {lang:"hi"}); expect(d.evidence).toHaveLength(140); expect(d.follow_up_question).toMatch(/[\u0900-\u097f]/); expect(d.follow_up_question.match(/\?/g)).toHaveLength(1); });
});
describe("schema guard", () => {
  const base = {answer_correct:false, misconception:"mastered", confidence:0.9, evidence:"14", follow_up_question:"Why?", teacher_note:"Check."};
  it("validates and recomputes correctness", () => expect(parseDiagnosis(base,q)?.answer_correct).toBe(true));
  it("accepts fenced JSON and clamps confidence", () => expect(parseDiagnosis('```json\n'+JSON.stringify({...base, confidence:5})+'\n```',q)?.confidence).toBe(1));
  it("rejects invalid labels and malformed JSON", () => { expect(parseDiagnosis({...base, misconception:"other"},q)).toBeNull(); expect(parseDiagnosis("{",q)).toBeNull(); });
  it("forces review below threshold", () => expect(parseDiagnosis({...base, confidence:0.4},q)?.misconception).toBe("needs_review"));
  it("preserves correctness when the evidence is ambiguous", () => expect(parseDiagnosis({...base, evidence:"14 or 24"},q)?.answer_correct).toBe(false));
});
it("runs the evaluation against fixtures", () => {
  const output = execFileSync(process.execPath, ["--import", "tsx", "scripts/eval.ts", "--set", "data/eval_set.json"], {encoding:"utf8"});
  expect(output).toContain("Overall agreement:"); expect(output).toContain("No real samples. Synthetic agreement is NOT evidence of accuracy."); expect(output).toContain("Mismatches:\n  none");
});
