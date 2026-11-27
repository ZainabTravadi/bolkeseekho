# Dependency security notes

Audits run on 2026-11-28: `npm audit --omit=dev` and `npm audit` both returned non-zero. The production report identifies two affected packages (Next and its PostCSS dependency); the full report identifies five packages. Package counts are not independent advisory counts. No audit fix or force option was run.

The lockfile has Next 15.5.29 with PostCSS 8.4.31. `npm view next@15 version` lists 15.5.29 as the newest published 15.x version; npm audit recommends Next 16.4.6 (a major update) for this dependency chain. Therefore no Next 15 patch/minor update resolves the reported issue, and versions remain unchanged. Next itself is reported through its PostCSS dependency, not a separate direct Next advisory in this audit.

| Advisory | Audit severity | Relevance and action |
| --- | --- | --- |
| [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93), PostCSS CSS stringification XSS | moderate | PostCSS is a Next production dependency. The app does not accept user-supplied CSS for stringification; runtime exploitability was not established. Remains in lockfile. |
| [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q), PostCSS source map file read | high | Production dependency; requires attacker-controlled CSS/source-map handling. No such input path was identified in the app; runtime exploitability not established. Remains in lockfile. |
| [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp), incomplete PostCSS source map fix | moderate | Production dependency; the app has no identified attacker-controlled CSS processing path. Runtime exploitability not established; remains in lockfile. |
| [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849), PostCSS source map path traversal | high | Production dependency; requires attacker-controlled source-map processing. No such app input path identified; runtime exploitability not established. Remains in lockfile. |
| [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9), Vitest mock redirect file read | moderate | Development/test tooling, not the standalone production server. Remains in development dependencies; restrict test-server exposure. |
| [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8), Vitest mock registration code injection | moderate | Development/test tooling, not the standalone production server. Remains; do not expose development/test services to untrusted networks. |
| [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3), Tinypool prototype-pollution RCE gadget | critical | Development/test worker dependency, not the standalone production server. Requires the advisory's prototype-pollution conditions; remains in tooling. |
| [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr), Tinypool worker-options RCE gadget | critical | Development/test worker dependency, not the standalone production server. Requires the advisory's prototype-pollution conditions; remains in tooling. |

Audit findings are point-in-time and can change. A production dependency appearing in an audit does not by itself prove that this app exposes the vulnerable path; absence of an identified path is not a security guarantee. Reassess upstream fixes before deployment.
