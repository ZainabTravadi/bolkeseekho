import { spawn } from "node:child_process";
import { mkdtemp, rm, access } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:net";

const root = resolve(process.cwd());
const temp = await mkdtemp(join(tmpdir(), "bolke-fresh-"));
const clone = join(temp, "repo");
const project = `bolkefresh${process.pid}${Date.now()}`;
const env = { ...process.env, NEXT_PUBLIC_ENABLE_GU: "false" };
for (const name of ["SARVAM_API_KEY", "DIAGNOSE_PROVIDER", "SARVAM_STT_MODEL", "SARVAM_TTS_MODEL", "SARVAM_CHAT_MODEL"]) delete env[name];
const plain = process.argv.includes("--plain");
if (process.platform === "win32" && process.env.LOCALAPPDATA) {
  const dockerBin = join(process.env.LOCALAPPDATA, "Programs", "DockerDesktop", "resources", "bin");
  if (existsSync(dockerBin)) env.Path = `${dockerBin};${env.Path ?? env.PATH ?? ""}`;
}
delete env.COMPOSE_FILE;
env.COMPOSE_PROJECT_NAME = project;
const command = (name, args, cwd, showOutput = false) => new Promise((resolveCommand, reject) => {
  const child = spawn(name, args, { cwd, env, shell: false, windowsHide: true });
  let output = "";
  child.stdout.on("data", chunk => { output += chunk; if (showOutput) process.stdout.write(chunk); });
  child.stderr.on("data", chunk => { output += chunk; if (showOutput) process.stderr.write(chunk); });
  child.on("error", reject);
  child.on("close", code => code === 0 ? resolveCommand(output.trim()) : reject(new Error(`${name} exited ${code}\n${output.slice(-5000)}`)));
});
const check = (name, success, detail = "") => { console.log(`${success ? "PASS" : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`); if (!success) failed = true; };
const absent = async path => { try { await access(path); return false; } catch (e) { if (e.code === "ENOENT") return true; throw e; } };
const freePort = () => new Promise((done, fail) => { const server = createServer(); server.once("error", fail); server.listen(0, "127.0.0.1", () => { const port = server.address().port; server.close(() => done(port)); }); });
const pause = ms => new Promise(done => setTimeout(done, ms));
let failed = false, cloned = false;
try {
  await command("git", ["clone", "--no-hardlinks", "--", root, clone], root);
  cloned = true;
  check("clone committed HEAD", true);
  for (const file of [".env", "data/real_eval.json", "node_modules"]) check(`clone excludes ${file}`, await absent(join(clone, file)));
  do { env.PORT = String(await freePort()); } while (env.PORT === "3000");
  check("isolated host port", true, env.PORT);
  const compose = ["compose"];
  await command("docker", [...compose, "up", ...(plain ? [] : ["--build"]), "-d"], clone);
  check(plain ? "docker compose up -d" : "docker compose up --build -d", true);
  const container = await command("docker", [...compose, "ps", "-q", "app"], clone);
  const imageId = await command("docker", ["inspect", "--format", "{{.Image}}", container], clone);
  const imageUser = await command("docker", ["image", "inspect", "--format", "{{.Config.User}}", imageId], clone);
  const imageSize = await command("docker", ["image", "inspect", "--format", "{{.Size}}", imageId], clone);
  check("runtime image user", imageUser === "node", imageUser);
  check("runtime image size", /^\d+$/.test(imageSize), `${imageSize} bytes`);
  const deadline = Date.now() + 180000;
  let healthy = false;
  while (Date.now() < deadline) {
    const status = await command("docker", ["inspect", "--format", "{{.State.Health.Status}}", container], clone);
    if (status === "healthy") { healthy = true; break; }
    if (status === "unhealthy") break;
    await pause(2000);
  }
  check("container healthcheck", healthy, healthy ? "healthy" : "not healthy within deadline");
  const base = `http://127.0.0.1:${env.PORT}`;
  for (const path of ["/", "/student", "/teacher", "/demo", "/api/config", "/manifest.webmanifest"]) {
    try {
      const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(10000) });
      check(`GET ${path}`, response.status === 200, `HTTP ${response.status}`);
      if (path === "/") {
        check("X-Content-Type-Options", response.headers.get("x-content-type-options")?.toLowerCase() === "nosniff");
        check("X-Frame-Options", response.headers.get("x-frame-options")?.toUpperCase() === "DENY");
      }
      if (path === "/api/config") {
        const config = await response.json();
        check("keyless config", config.stt === "browser" && config.tts === "browser" && config.diagnose === "rules" && JSON.stringify(config.languages) === JSON.stringify(["hi", "en"]));
      }
    } catch (error) { check(`GET ${path}`, false, error.message); }
  }
} catch (error) { check("fresh verification", false, error.message); }
finally {
  if (cloned) {
    try { await command("docker", ["compose", "down", "-v"], clone); check("docker compose down -v", true); }
    catch (error) { check("docker compose down -v", false, error.message); }
  }
  try { await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); check("remove temporary clone", true); }
  catch (error) { check("remove temporary clone", false, error.message); }
}
if (failed) process.exitCode = 1;
