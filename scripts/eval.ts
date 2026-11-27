import { readFile } from "node:fs/promises";
import { diagnose } from "../lib/diagnose";
import { questions } from "../lib/questions";
import { LABELS, type Label, type Lang } from "../lib/types";

type Fixture = { id: string; questionId: string; transcript: string; lang: Lang; expected_label: Label; source: "synthetic" | "real" };
async function main() {
  const index = process.argv.indexOf("--set");
  if (index !== -1 && !process.argv[index + 1]) throw new Error("--set requires a path");
  const fixtures: Fixture[] = JSON.parse(await readFile(index < 0 ? "data/eval_set.json" : process.argv[index + 1], "utf8"));
  const results = await Promise.all(fixtures.map(async f => {
    const question = questions.find(q => q.id === f.questionId);
    if (!question || !LABELS.includes(f.expected_label) || !["hi", "en", "gu"].includes(f.lang) || !["synthetic", "real"].includes(f.source)) throw new Error(`Invalid fixture: ${f.id}`);
    return { ...f, actual: (await diagnose(question, f.transcript, { lang: f.lang })).misconception };
  }));
  const rate = (a: number, b: number) => b ? `${(100 * a / b).toFixed(1)}% (${a}/${b})` : "n/a (0/0)";
  console.log(`Overall agreement: ${rate(results.filter(r => r.actual === r.expected_label).length, results.length)}`);
  for (const source of ["synthetic", "real"] as const) { const rows = results.filter(r => r.source === source); console.log(`${source} agreement: ${rate(rows.filter(r => r.actual === r.expected_label).length, rows.length)}`); }
  console.log("Per-label precision / recall:");
  for (const label of LABELS) { const tp = results.filter(r => r.actual === label && r.expected_label === label).length; console.log(`  ${label}: ${rate(tp, results.filter(r => r.actual === label).length)} / ${rate(tp, results.filter(r => r.expected_label === label).length)}`); }
  console.log("Confusion matrix (rows=expected, columns=predicted):");
  console.log(`  ${LABELS.join(" | ")}`);
  for (const label of LABELS) console.log(`  ${label}: ${LABELS.map(predicted => results.filter(r => r.expected_label === label && r.actual === predicted).length).join(" | ")}`);
  console.log(`needs_review rate: ${rate(results.filter(r => r.actual === "needs_review").length, results.length)}`);
  const mismatches = results.filter(r => r.actual !== r.expected_label);
  console.log("Mismatches:");
  if (!mismatches.length) console.log("  none");
  for (const r of mismatches) console.log(`  ${r.id} (${r.questionId}): expected ${r.expected_label}, got ${r.actual}; transcript: ${JSON.stringify(r.transcript)}`);
  if (!results.some(r => r.source === "real")) console.log("No real samples. Synthetic agreement is NOT evidence of accuracy.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
