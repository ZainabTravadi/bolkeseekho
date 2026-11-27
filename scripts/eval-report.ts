import { readFile, writeFile, mkdir } from "node:fs/promises";
import { generateReport, type Fixture } from "../lib/eval-report";

async function main() {
  const synthetic: Fixture[] = JSON.parse(await readFile("data/eval_set.json", "utf8"));
  if (!Array.isArray(synthetic) || synthetic.some(f => f.source !== "synthetic")) throw new Error("Synthetic file must contain only synthetic rows");
  let real: Fixture[] = [];
  let present = true;
  try { real = JSON.parse(await readFile("data/real_eval.json", "utf8")); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") present = false; else throw error; }
  if (!Array.isArray(real) || real.some(f => f.source !== "real")) throw new Error("Real file must contain only real rows");
  const report = await generateReport([...synthetic, ...real], new Date().toISOString().slice(0, 10), present);
  await mkdir("docs", { recursive: true });
  await writeFile("docs/EVALUATION.md", report, "utf8");
  console.log("Wrote docs/EVALUATION.md");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
