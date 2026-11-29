import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("documents the application environment and offers a plain Compose verification", () => {
  const readme = readFileSync("README.md", "utf8");
  const example = readFileSync(".env.example", "utf8");
  for (const name of ["SARVAM_API_KEY", "SARVAM_STT_MODEL", "SARVAM_TTS_MODEL", "SARVAM_CHAT_MODEL", "DIAGNOSE_PROVIDER", "NEXT_PUBLIC_ENABLE_GU", "PORT", "LOCALAPPDATA"]) {
    expect(example).toMatch(new RegExp(`^${name}=`, "m"));
    expect(readme).toContain(`| \`${name}\` |`);
  }
  expect(readFileSync("scripts/verify-fresh.mjs", "utf8")).toContain('process.argv.includes("--plain")');
});
