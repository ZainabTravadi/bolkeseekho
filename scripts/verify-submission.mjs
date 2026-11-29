import { spawnSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';

let failures = 0;
function check(name, ok, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); if (!ok) failures++; }
const git = spawnSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
check('git tracked-file inventory', git.status === 0);
const files = git.stdout.split('\0').filter(Boolean);
const read = path => readFileSync(path, 'utf8');
const excluded = files.filter(p => /(^|\/)\.env$|(^|\/)real_eval\.json$|\.(pem|key)$|(^|\/)(node_modules|\.next)(\/|$)/i.test(p));
check('no prohibited tracked files', !excluded.length, excluded.join(', '));
const large = files.filter(p => existsSync(p) && statSync(p).size > 1024*1024);
console.log(large.length ? `WARN tracked files over 1 MiB: ${large.join(', ')}` : 'PASS no tracked files over 1 MiB');
const textFiles = files.filter(p => existsSync(p) && /\.(?:md|tsx?|mjs|cjs|js|json|ya?ml|css|svg|txt)$/.test(p));
const docs = textFiles.filter(p => /(^|\/)(docs\/.*|README\.md|AGENTS\.md|LICENSE)$/i.test(p));
const privatePattern = new RegExp('C:' + String.fromCharCode(92,92) + 'Users|/Users/|/home/|\\b' + 'DE' + 'LL\\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}', 'i');
const privacyHits = docs.filter(p => privatePattern.test(read(p)));
check('tracked docs contain no local paths, username or emails', !privacyHits.length, privacyHits.join(', '));
// Values must be directly assigned or separated by punctuation, not ordinary prose.
const secretPattern = new RegExp('(?:api[_-]?)?(?:key|token|secret)["\\\']?\\s*[:=]\\s*["\\\']?([A-Za-z0-9_-]{30,})\\b', 'i');
const secrets = textFiles.filter(p => secretPattern.test(read(p)));
check('no key-like assignments in tracked text', !secrets.length, secrets.join(', '));
const source = textFiles.filter(p => /\.(?:tsx?|mjs|cjs|js)$/.test(p));
const vars = new Set();
for (const p of source) for (const match of read(p).matchAll(/process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g)) vars.add(match[1]);
const example = read('.env.example'), readme = read('README.md');
const missingExample = [...vars].filter(name => !new RegExp(`^${name}=`, 'm').test(example));
const missingReadme = [...vars].filter(name => !new RegExp(`^\\|\\s*\\x60?${name}\\x60?\\s*\\|`, 'm').test(readme));
check('source environment variables in .env.example', !missingExample.length, missingExample.join(', '));
check('source environment variables in README table', !missingReadme.length, missingReadme.join(', '));
check('LICENSE exists', existsSync('LICENSE'));
for (const [label, pattern] of [['Quickstart with docker compose up', /## Quickstart[\s\S]*?docker compose up/i], ['environment table', /## Environment variables[\s\S]*?\|\s*Name\s*\|/i], ['keyless mode', /## Keyless mode/i], ['limits', /## Limits/i], ['privacy', /## Privacy/i]]) check(`README ${label}`, pattern.test(readme));
console.log('Fresh clone plain Compose pass:');
const fresh = spawnSync(process.execPath, ['scripts/verify-fresh.mjs', '--plain'], { stdio: 'inherit', env: process.env, windowsHide: true });
check('fresh clone plain Compose pass', fresh.status === 0);
if (failures) process.exitCode = 1;
