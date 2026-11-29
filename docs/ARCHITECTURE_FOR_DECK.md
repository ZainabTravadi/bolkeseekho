# Architecture for deck

## Built and not built

Five fixed Grade 3 subtraction problems, a voice/demo-input student flow, rule-first diagnosis and a teacher review map exist (`lib/questions.ts`, `lib/flow.ts`, `components/StudentExperience.tsx`, `components/TeacherExperience.tsx`). A real-world accuracy validation, completed pilot, cross-device synchronization and deployed link are NOT VERIFIABLE FROM REPO (`docs/EVALUATION.md`, `lib/store.ts`).

## Component map

- Pages: `app/page.tsx`, `app/student/page.tsx`, `app/teacher/page.tsx`, `app/demo/page.tsx`.
- UI: `components/StudentExperience.tsx`, `TeacherExperience.tsx`, `TeacherDrawer.tsx`, `Presenter.tsx`, `LanguageSwitcher.tsx`, `NetworkBadge.tsx`, `AppBoundary.tsx`.
- Domain: `lib/questions.ts`, `parse.ts`, `diagnose.ts`, `schema.ts`, `flow.ts`, `store.ts`, `teacher.ts`, `i18n.ts`, `seed.ts`.
- Speech: `lib/speech/` browser/server adapters, factory, recorder, silence detector, timeouts and limiter.
- Server: `app/api/config/route.ts`, `app/api/stt/route.ts`, `app/api/tts/route.ts`, `app/api/diagnose/route.ts`.

## Student state machine

Source: `lib/flow.ts`. UI orchestration and timeouts: `components/StudentExperience.tsx`, `lib/speech/factory.ts`.

| State | Transition |
| --- | --- |
| idle | START -> askingQuestion |
| askingQuestion | LISTEN -> listening; two failed answers or two No responses -> showingResult with needs_review |
| listening | TRANSCRIBING -> transcribing; HEARD -> confirming, askingQuestion (retry/ambiguous), or showingResult |
| transcribing | HEARD follows same parse and retry path |
| confirming | YES -> diagnosing; NO -> retry or review after second No |
| diagnosing | DIAGNOSED -> showingResult for review or followUpSpeaking otherwise |
| followUpSpeaking | FOLLOWUP_READY -> followUpListening |
| followUpListening | FOLLOWUP_HEARD -> showingResult; compare parsed answer with correct answer |
| showingResult | NEXT -> next question or finished after five |
| finished | RESET -> idle |
| error | RETRY -> askingQuestion; voice errors expose demo input |

A hidden page resets active stages to askingQuestion. Speech config timeout is 5 s; server calls STT 15 s, TTS 10 s, chat 8 s; factory TTS limit 15 s (`lib/speech/factory.ts`, `lib/speech/server.ts`). Browser STT defaults 15 s / 2 s silence; server recorder caps at 12 s and ends after 1.5 s post-speech silence (`lib/speech/browserStt.ts`, `lib/speech/serverStt.ts`, `lib/speech/silence.ts`).

## Diagnosis

Allowed labels are borrowing, place_value, reversed_subtraction, careless_slip, language_issue, mastered and needs_review (`lib/types.ts`). Rules in `lib/diagnose.ts`: no answer 0.2; ambiguous 0.4; correct 0.9; borrowing signature 0.8 or 0.9 with cues; reversed-columns signature 0.8 or 0.9 with cues; ?1 or digit transpose 0.65; place-value cues 0.6; otherwise review 0.3. Confidence below 0.6 forces needs_review (`lib/diagnose.ts`, `lib/schema.ts`). language_issue is an allowed label but is not emitted by the rules branches.

Computed using `npx tsx -e` and the exported signature functions (`lib/questions.ts`):

| Question | Correct | Forgot tens | Reversed |
| --- | ---: | ---: | ---: |
| 52-38 | 14 | 24 | 26 |
| 61-27 | 34 | 44 | 46 |
| 73-45 | 28 | 38 | 32 |
| 40-18 | 22 | 32 | 38 |
| 83-49 | 34 | 44 | 46 |

Optional Sarvam chat is attempted only for rules needs_review or place_value with provider selected and a key; invalid, uncertain or failed responses fall back to rules. Signature matches are not eligible for override (`app/api/diagnose/route.ts`).

## Fallbacks, limits and dependencies

| Dependency | Use and data | Failure or absence |
| --- | --- | --- |
| Browser speech recognition | Audio through browser API; vendor handling depends on browser | Unsupported or denied -> demo input (`lib/speech/browserStt.ts`, `components/StudentExperience.tsx`) |
| Browser speech synthesis | Text read aloud | App proceeds with text (`lib/speech/browserTts.ts`, `components/StudentExperience.tsx`) |
| Sarvam STT | Keyed audio sent to service | Browser fallback (`lib/speech/server.ts`, `lib/speech/factory.ts`) |
| Sarvam TTS | Keyed text sent to service | Browser fallback (`lib/speech/server.ts`, `lib/speech/factory.ts`) |
| Sarvam chat | Keyed question and transcript only when configured | Local rules (`app/api/diagnose/route.ts`) |
| MediaRecorder / AudioContext | Capture and convert audio in browser | Browser speech or demo input (`lib/speech/serverStt.ts`, `lib/speech/factory.ts`) |
| localStorage | Results and IDs in the browser | Memory fallback; no cross-device sync (`lib/store.ts`) |
| BroadcastChannel / storage event | Notify other tabs | Storage listener fallback (`lib/store.ts`) |
| Wake Lock | Keep screen awake during session | Failure ignored (`components/StudentExperience.tsx`) |
| Teacher | Review, override and export | Labels remain model/rules suggestions (`components/TeacherExperience.tsx`) |

Support varies by browser. STT route accepts PCM WAV with audio MIME, max 2 MiB and 30 seconds; TTS caps 300 characters, diagnosis 500 characters. Each server route uses an in-memory 60/minute IP limiter (`app/api/stt/route.ts`, `app/api/tts/route.ts`, `app/api/diagnose/route.ts`, `lib/speech/rateLimit.ts`). The limiter is per instance and resets on restart. At scale, browser-local storage and per-instance limiting do not provide shared persistence or shared enforcement (`lib/store.ts`, `lib/speech/rateLimit.ts`).

## Storage and privacy

Pseudonymous IDs, transcripts and labels persist in localStorage until cleared or browser data is removed; storage failure falls back to memory (`lib/store.ts`). Audio is processed in memory and is not written to disk or logs by the app (`lib/speech/serverStt.ts`, `app/api/stt/route.ts`). Sarvam audio/text leaves the device only with configured server services; browser speech can also use its browser vendor (`lib/speech/server.ts`, `lib/speech/browserStt.ts`). Third-party retention is not established by this repo.

## Stack and operation

Node 20, Next 15.5.29, React 19.3.1, Tailwind 4.3.5, TypeScript 5.9.3, Vitest 3.2.7, Zod 4.6.7 (`package-lock.json`, `Dockerfile`). Docker uses `node:20-alpine`, `npm ci`, standalone output, a multi-stage build and non-root node user (`Dockerfile`, `next.config.ts`); Compose provides the healthcheck (`docker-compose.yml`). Image size is build-dependent: 306660102 bytes observed in a prior real `npm run verify:fresh` run. CI runs install, lint, typecheck, tests, build and Docker build (`.github/workflows/ci.yml`). Observed `npm test`: 92 passed. A local production `npm run build` reported first-load JS: `/` 106 kB, `/student` 147 kB, `/teacher` 116 kB, `/demo` 106 kB; shared JS 103 kB. Sizes are build output, not measured network performance.

Keyless: `docker compose up` (no `.env`); with keys: copy `.env.example` to `.env`, set the optional key locally, then `docker compose up --build` (`README.md`, `docker-compose.yml`). Speech recognition on children is not validated. Gujarati remains flagged off by default and needs review (`components/LanguageSwitcher.tsx`, `README.md`). Real evaluation file was absent in the inspected `data/` directory.

Diagrams: `docs/assets/diagrams/flow.mmd`, `sequence.mmd`, `fallback.mmd`, `storage.mmd`; corresponding simplified SVG diagrams are presenter aids, not additional implementation.
