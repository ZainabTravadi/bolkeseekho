# BolKeSeekho

[![CI](https://github.com/ZainabTravadi/bolkeseekho/actions/workflows/ci.yml/badge.svg)](https://github.com/ZainabTravadi/bolkeseekho/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/assets/diagrams/Vintage%20Indian%20Teacher%20With%20Book.png" alt="Illustration of a teacher holding a book" width="320">
</p>

<p align="center">A voice-first subtraction activity that helps teachers review a child's likely reasoning.</p>

## Why voice

Children can explain their thinking aloud. A spoken explanation can give a teacher more context than a number alone. Speech recognition and rules can still make mistakes, so the teacher decides.

## Quickstart

```sh
docker compose up
```

Open http://localhost:3000. No keys or `.env` file are required. Use `docker compose up --build` to rebuild; stop with `docker compose down`.

## Keyless mode vs With keys

Without keys, the app uses browser speech where available, local rules, and Demo voices when speech is unavailable. Browser speech may depend on the browser vendor and network. For optional Sarvam services, copy `.env.example` to `.env` and set `SARVAM_API_KEY` locally; never commit it. `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, and `SARVAM_CHAT_MODEL` select models. `DIAGNOSE_PROVIDER=rules` is the default; `sarvam` enables optional chat refinement when a key exists. `NEXT_PUBLIC_ENABLE_GU=true` enables experimental Gujarati at build time. All are optional.

## Environment variables

All application settings are optional; keyless mode works without any variables.

| Name | Required | Default | Where used | Purpose | Secret? |
| --- | --- | --- | --- | --- | --- |
| `SARVAM_API_KEY` | No | Empty | `lib/speech/server.ts`, `app/api/` | Enable optional Sarvam services | Yes |
| `SARVAM_STT_MODEL` | No | `saaras:v4` | `lib/speech/server.ts` | Speech recognition model | No |
| `SARVAM_TTS_MODEL` | No | `bulbul:v4-flash` | `lib/speech/server.ts` | Speech synthesis model | No |
| `SARVAM_CHAT_MODEL` | No | `sarvam-105b` | `lib/speech/server.ts` | Optional chat model | No |
| `DIAGNOSE_PROVIDER` | No | `rules` | `app/api/diagnose/route.ts` | Set `sarvam` for eligible refinements | No |
| `NEXT_PUBLIC_ENABLE_GU` | No | `false` | `components/LanguageSwitcher.tsx`, `docker-compose.yml` | Experimental Gujarati at build time | No |
| `PORT` | No | `3000` | `docker-compose.yml`, `Dockerfile` | Compose host port; container listens on 3000 | No |
| `LOCALAPPDATA` | No | Set by Windows | `scripts/verify-fresh.mjs` | Find Docker CLI on Windows | No |

## API keys

The only application API key is `SARVAM_API_KEY`. It is optional and used on the server, never sent to the browser. Copy `.env.example` to `.env` and set it locally; never commit it.

## For judges: 2-minute tour

Open `/demo` on a laptop. Reset live data with **R** (confirmation required); **1**, **2**, **3**, **4** select demo inputs 14, 24, 26 and empty for the first question. **L** changes language and **C** toggles clean mode. Confirm the number in the student pane, then follow the real flow. Captions report the transcript, understood number and actual diagnosis when available. The teacher pane's Presenter mode includes labelled demo input; Live and export exclude it. See `components/Presenter.tsx`.

## Links

- Demo video: (added at submission)
- Pitch deck: (added at submission)

## Try it in 60 seconds

1. Open `/student`, choose a language, tap Start and allow microphone access, or choose the clearly labelled Demo voices if speech is unavailable.
2. For 52 - 38, try the answer **24** (borrowing signature), **26** (reversed-columns signature), or **14** (correct). Confirm the number; listen to or read the follow-up and advance.
3. Open `/teacher` to inspect the Demo class or saved Live sessions; the modes are separate. Teachers can review and override labels.

## How it works

```mermaid
flowchart LR
    A[Student speaks] --> B[Speech adapter] --> C[Confirm number] --> D["/api/diagnose"]
    D --> E[Rules first] --> F[Optional LLM refinement]
    F --> G[Follow-up spoken] --> H[Session store] --> I[Teacher class map]
    I --> J[Teacher override] --> K[Export] --> L[Evaluation]
```

The LLM refinement is eligible only for rules results needing review or marked place value; it cannot override a borrowing or reversed-columns signature match.

| Question | Correct | Forgot to reduce tens | Reversed columns |
| --- | ---: | ---: | ---: |
| 52 - 38 | 14 | 24 | 26 |
| 61 - 27 | 34 | 44 | 46 |
| 73 - 45 | 28 | 38 | 32 |
| 40 - 18 | 22 | 32 | 38 |
| 83 - 49 | 34 | 44 | 46 |

## Evaluation

See [evaluation report](docs/EVALUATION.md). Synthetic fixtures are written to match the rules and are not evidence of real-world accuracy. No real evaluation file is currently in the repository. To evaluate real answers: run sessions with consent, teacher-label answers in Live sessions, export labelled answers to `data/real_eval.json`, then run `npm run eval:report` or `npm run eval -- --set data/real_eval.json`. Treat fewer than 30 real answers as indicative only; protect transcripts and do not commit them without appropriate consent. See the [pilot protocol](docs/PILOT_PROTOCOL.md).

## Project structure

`app/` routes and API; `components/` screens; `lib/` rules, speech adapters and store; `data/` fixtures and demo class; `scripts/` evaluation and smoke scripts; `tests/` tests; `docs/` submission evidence.

## Limits

Five fixed Grade 3 subtraction questions and rule-based answer signatures cannot establish a child's reasoning. Speech can mishear. The app is not a grading tool; the teacher has the final say. See [dependencies](docs/DEPENDENCIES.md) and [privacy and limits](docs/PRIVACY_AND_LIMITS.md).

## Privacy

Audio is processed to text and is not saved by the app. Transcripts, pseudonymous IDs and labels are held in browser localStorage when available; exports contain transcripts. Keyed speech or optional chat sends relevant audio or text to Sarvam; browser speech can also use a vendor service. Third-party retention is governed by the provider. The project has not been legally reviewed.

## Gujarati status

Gujarati is experimental and hidden unless `NEXT_PUBLIC_ENABLE_GU=true` at build time. UI copy and number words need native-speaker review.

### Needs native-speaker review

All Gujarati number words and Roman transliterations below, including variants, need native-speaker review. They were compared with [Learn Gujarati](https://learngujarati.net/numbers.html) and [Indian Digits](https://indiandigits.com/gujarati_numbers_reference), but not independently verified by a native speaker.

Additional unverified aliases: ચુંમાળીસ, છેતાળીસ, chhetalis, chhavvis, atthavish.

0: શૂન્ય (shunya); 1: એક (ek); 2: બે (be); 3: ત્રણ (tran); 4: ચાર (char); 5: પાંચ (panch); 6: છ (chha); 7: સાત (sat); 8: આઠ (aath); 9: નવ (nav)

10: દસ (das); 11: અગિયાર (agiyar); 12: બાર (baar); 13: તેર (ter); 14: ચૌદ (chaud); 15: પંદર (pandar); 16: સોળ (sol); 17: સત્તર (sattar); 18: અઢાર (adhar); 19: ઓગણીસ (oganis)

20: વીસ (vis); 21: એકવીસ (ekvis); 22: બાવીસ (bavis); 23: તેવીસ (tevis); 24: ચોવીસ (chovis); 25: પચ્ચીસ (pachis); 26: છવ્વીસ (chhavis); 27: સત્તાવીસ (sattavis); 28: અઠ્ઠાવીસ (atthavis); 29: ઓગણત્રીસ (ogantris)

30: ત્રીસ (tris); 31: એકત્રીસ (ekatris); 32: બત્રીસ (batris); 33: તેત્રીસ (tetris); 34: ચોત્રીસ (chotris); 35: પાંત્રીસ (pantris); 36: છત્રીસ (chhatris); 37: સડત્રીસ (sadatris); 38: આડત્રીસ (adatris); 39: ઓગણચાલીસ (oganchalis)

40: ચાલીસ (chalis); 41: એકતાલીસ (ektalis); 42: બેતાલીસ (betalis); 43: તેંતાલીસ (tentalis); 44: ચુંમાલીસ (chumalis); 45: પિસ્તાલીસ (pistalis); 46: છેંતાલીસ (chhentalis); 47: સુડતાલીસ (sudtalis); 48: અડતાલીસ (adtalis); 49: ઓગણપચાસ (oganpachas)

50: પચાસ (pachas); 51: એકાવન (ekavan); 52: બાવન (bavan); 53: ત્રેપન (trepan); 54: ચોપન (chopan); 55: પંચાવન (panchavan); 56: છપ્પન (chhappan); 57: સત્તાવન (sattavan); 58: અઠ્ઠાવન (atthavan); 59: ઓગણસાઠ (ogansath)

60: સાઠ (saath); 61: એકસઠ (eksath); 62: બાસઠ (basath); 63: ત્રેસઠ (tresath); 64: ચોસઠ (chosath); 65: પાંસઠ (pansath); 66: છાસઠ (chhasath); 67: સડસઠ (sadsath); 68: અડસઠ (adsath); 69: ઓગણસિત્તેર (ogansitter)

70: સિત્તેર (sitter); 71: એકોતેર (ekoter); 72: બોતેર (boter); 73: તોતેર (toter); 74: ચુંમોતેર (chumoter); 75: પંચોતેર (panchoter); 76: છોતેર (chhoter); 77: સિત્યોતેર (sityoter); 78: ઇઠ્યોતેર (ithyoter); 79: અગણયાએંસી (aganayensi)

80: એંસી (ensi); 81: એક્યાસી (ekyasi); 82: બ્યાસી (byasi); 83: ત્યાસી (tyasi); 84: ચોર્યાસી (choryasi); 85: પંચાસી (panchasi); 86: છ્યાસી (chhyasi); 87: સિત્યાસી (sityasi); 88: ઇઠ્યાસી (ithyasi); 89: નેવ્યાસી (nevyasi)

90: નેવું (nevu); 91: એકાણું (ekanu); 92: બાણું (banu); 93: ત્રાણું (tranu); 94: ચોરાણું (choranu); 95: પંચાણું (panchanu); 96: છન્નું (chhannu); 97: સત્તાણું (sattanu); 98: અઠ્ઠાણું (atthanu); 99: નવ્વાણું (navvanu)

## Scripts

`npm run dev`, `build`, `start`, `lint`, `typecheck`, `test`, `eval`, `eval:report`, `verify:fresh`, `verify:submission`, and `sarvam:smoke` (the last skips if no key is provided). See `package.json` for exact commands.

## Tech stack

Next.js App Router, TypeScript, React, Tailwind CSS, Vitest, ESLint, Node 20 and Docker Compose.
