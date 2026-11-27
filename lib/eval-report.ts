import { diagnose } from "./diagnose";
import { questions } from "./questions";
import { extractAnswer } from "./parse";
import { LABELS, type Label, type Lang } from "./types";

export type Fixture = { id: string; questionId: string; transcript: string; lang: Lang; expected_label: Label; source: "synthetic" | "real" };
type Row = Fixture & { actual: Label };
const rate = (n: number, total: number) => total ? `${(100 * n / total).toFixed(1)}% (${n}/${total})` : "n/a (0/0)";

export async function generateReport(fixtures: Fixture[], date: string, realFilePresent: boolean): Promise<string> {
  const rows: Row[] = await Promise.all(fixtures.map(async f => {
    const question = questions.find(q => q.id === f.questionId);
    if (!question || typeof f.id !== "string" || typeof f.transcript !== "string" || !LABELS.includes(f.expected_label) || !["hi", "en", "gu"].includes(f.lang) || !["synthetic", "real"].includes(f.source)) throw new Error("Invalid evaluation fixture");
    return { ...f, actual: (await diagnose(question, f.transcript, { lang: f.lang })).misconception };
  }));
  const real = rows.filter(r => r.source === "real");
  const lines = ["# Evaluation report", "", "## What these numbers mean", "", "**Synthetic fixtures were written to match the rules. Agreement checks the code; it is not evidence of accuracy.** Only real rows from teacher-labelled spoken answers can provide evidence; fewer than 30 real answers are indicative only, and representativeness still matters.", "", `Report date (UTC): ${date}. This report reruns the local rules, not optional Sarvam refinements.`, "", `Real evaluation file: ${realFilePresent ? "present" : "not present"}.`, ""];
  if (!realFilePresent) lines.push("No real evaluation file exists. To create one:", "", "1. Run live student sessions with consent and complete the five-question flow.", "2. On /teacher, select Live sessions and label the answers after reviewing them.", "3. Select Export labelled answers and save the JSON as `data/real_eval.json`.", "4. Run `npm run eval:report`; keep the exported transcripts private and do not commit them without appropriate consent.", "");
  else if (!real.length) lines.push("The real evaluation file contains no real rows.", "");
  for (const [title, subset] of [["All rows (mixed sources; not an accuracy estimate)", rows], ["Synthetic", rows.filter(r => r.source === "synthetic")], ["Real", real]] as [string, Row[]][]) {
    lines.push(`## ${title}`, "", `Samples: ${subset.length}`, `Overall agreement: ${rate(subset.filter(r => r.actual === r.expected_label).length, subset.length)}`, `needs_review rate: ${rate(subset.filter(r => r.actual === "needs_review").length, subset.length)}`, "", "Per-label agreement is the proportion of rows with that teacher/fixture label predicted correctly (recall).", "", "| Expected label | Agreement |", "| --- | ---: |");
    for (const label of LABELS) { const group = subset.filter(r => r.expected_label === label); lines.push(`| ${label} | ${rate(group.filter(r => r.actual === label).length, group.length)} |`); }
    lines.push("", "Confusion matrix: rows are expected labels; columns are rules predictions.", "", `| Expected \\ predicted | ${LABELS.join(" | ")} |`, `| --- | ${LABELS.map(() => "---:").join(" | ")} |`);
    for (const label of LABELS) lines.push(`| ${label} | ${LABELS.map(pred => subset.filter(r => r.expected_label === label && r.actual === pred).length).join(" | ")} |`);
    lines.push("");
  }
  const mismatches = rows.filter(r => r.actual !== r.expected_label);
  const safe = (s: string) => s.replace(/[\r\n|`]/g, " ").slice(0, 100);
  lines.push("## Mismatches", "", "Transcripts are omitted to reduce disclosure; inspect the source file privately.", "");
  if (!mismatches.length) lines.push("None.", "");
  for (const r of mismatches) lines.push(`- ${safe(r.source)} / ${safe(r.id)} / ${safe(r.questionId)}: expected ${r.expected_label}; predicted ${r.actual}.`);
  lines.push("", "## Real error analysis", "");
  const errors = mismatches.filter(r => r.source === "real");
  if (!errors.length) lines.push(real.length ? "No real mismatches in the available rows." : "No real rows available to analyse.");
  for (const r of errors) {
    const question = questions.find(q => q.id === r.questionId)!;
    const parsed = extractAnswer(r.transcript, question, r.lang);
    const clue = parsed.ambiguous ? "answer extraction was ambiguous" : parsed.value === null ? "no answer number was extracted" : `the extracted answer was ${parsed.value} (correct: ${question.correct})`;
    lines.push(`- ${safe(r.id)} (${safe(r.questionId)}): rules returned ${r.actual}; teacher selected ${r.expected_label}; ${clue}. Possible cause: the extraction or rule cues differed from the teacher's interpretation; the data do not establish why.`);
  }
  return lines.join("\n") + "\n";
}
