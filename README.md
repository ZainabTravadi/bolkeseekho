# BolKeSeekho

A voice-first tool for children to explain subtraction and teachers to understand their learning.

## Quickstart

```sh
docker compose up --build
```

Open http://localhost:3000.

## Keyless mode

The app runs without a `.env` file or API keys. Speech adapters fall back to browser speech recognition and speech synthesis; diagnosis uses rules. All settings in `.env.example` are optional. Sarvam keys stay on the server. If browser speech is unavailable, the factory reports that voice is unavailable so a future UI can offer samples.

The STT endpoint accepts PCM WAV audio up to 2 MB and 30 seconds, validating duration before sending it to Sarvam. The browser adapter converts recordings to mono 16 kHz WAV. Audio is held only for the request and is never written to disk or logged. Rate limiting is in-memory and per process; forwarded IP headers require a trusted proxy that overwrites them.

Run `npm run sarvam:smoke` with a server-side API key to check TTS, STT and chat. It skips without a key. Sarvam's REST documentation lists WAV, MP3, AAC, AIFF, OGG/Opus, FLAC, MP4/M4A, AMR, WMA, WebM and PCM; it supports `hi-IN`, `en-IN` and `gu-IN`. Hindi and English are enabled by default; Gujarati is experimental and requires a build with `NEXT_PUBLIC_ENABLE_GU=true`. REST STT has a 30-second limit and TTS returns base64 WAV in `audios`. Defaults and request shapes follow [STT](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert) and [chat](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) documentation.

## Turning real sessions into your accuracy number

Run live student sessions, then open the teacher view and label answers as a teacher. Export labelled answers, save the downloaded JSON file under `data`, and run:

```sh
npm run eval -- --set data/<file>.json
```

Only teacher-labelled live answers are exported; demo data and demo overrides stay separate. Agreement with a small or unrepresentative set is not a reliable accuracy estimate. The class map uses the most common teacher label when any are present, otherwise the most common AI label; ties use teaching priority. Impact uses the original AI diagnoses, and follow-up improvement uses answers for which a follow-up was scheduled by the student flow.

## Needs native-speaker review

Gujarati is disabled by default. All of the following Gujarati number words and Roman transliterations, including spelling and pronunciation variants, need a native speaker to double-check them. The list was compared with [Learn Gujarati](https://learngujarati.net/numbers.html) and [Indian Digits](https://indiandigits.com/gujarati_numbers_reference), but not independently verified by a native speaker. Gujarati interface copy also needs review.

Additional unverified aliases: ચુંમાળીસ, છેતાળીસ, chhetalis, chhavvis, atthavish.

- 0: શૂન્ય (shunya)
- 1: એક (ek)
- 2: બે (be)
- 3: ત્રણ (tran)
- 4: ચાર (char)
- 5: પાંચ (panch)
- 6: છ (chha)
- 7: સાત (sat)
- 8: આઠ (aath)
- 9: નવ (nav)
- 10: દસ (das)
- 11: અગિયાર (agiyar)
- 12: બાર (baar)
- 13: તેર (ter)
- 14: ચૌદ (chaud)
- 15: પંદર (pandar)
- 16: સોળ (sol)
- 17: સત્તર (sattar)
- 18: અઢાર (adhar)
- 19: ઓગણીસ (oganis)
- 20: વીસ (vis)
- 21: એકવીસ (ekvis)
- 22: બાવીસ (bavis)
- 23: તેવીસ (tevis)
- 24: ચોવીસ (chovis)
- 25: પચ્ચીસ (pachis)
- 26: છવ્વીસ (chhavis)
- 27: સત્તાવીસ (sattavis)
- 28: અઠ્ઠાવીસ (atthavis)
- 29: ઓગણત્રીસ (ogantris)
- 30: ત્રીસ (tris)
- 31: એકત્રીસ (ekatris)
- 32: બત્રીસ (batris)
- 33: તેત્રીસ (tetris)
- 34: ચોત્રીસ (chotris)
- 35: પાંત્રીસ (pantris)
- 36: છત્રીસ (chhatris)
- 37: સડત્રીસ (sadatris)
- 38: આડત્રીસ (adatris)
- 39: ઓગણચાલીસ (oganchalis)
- 40: ચાલીસ (chalis)
- 41: એકતાલીસ (ektalis)
- 42: બેતાલીસ (betalis)
- 43: તેંતાલીસ (tentalis)
- 44: ચુંમાલીસ (chumalis)
- 45: પિસ્તાલીસ (pistalis)
- 46: છેંતાલીસ (chhentalis)
- 47: સુડતાલીસ (sudtalis)
- 48: અડતાલીસ (adtalis)
- 49: ઓગણપચાસ (oganpachas)
- 50: પચાસ (pachas)
- 51: એકાવન (ekavan)
- 52: બાવન (bavan)
- 53: ત્રેપન (trepan)
- 54: ચોપન (chopan)
- 55: પંચાવન (panchavan)
- 56: છપ્પન (chhappan)
- 57: સત્તાવન (sattavan)
- 58: અઠ્ઠાવન (atthavan)
- 59: ઓગણસાઠ (ogansath)
- 60: સાઠ (saath)
- 61: એકસઠ (eksath)
- 62: બાસઠ (basath)
- 63: ત્રેસઠ (tresath)
- 64: ચોસઠ (chosath)
- 65: પાંસઠ (pansath)
- 66: છાસઠ (chhasath)
- 67: સડસઠ (sadsath)
- 68: અડસઠ (adsath)
- 69: ઓગણસિત્તેર (ogansitter)
- 70: સિત્તેર (sitter)
- 71: એકોતેર (ekoter)
- 72: બોતેર (boter)
- 73: તોતેર (toter)
- 74: ચુંમોતેર (chumoter)
- 75: પંચોતેર (panchoter)
- 76: છોતેર (chhoter)
- 77: સિત્યોતેર (sityoter)
- 78: ઇઠ્યોતેર (ithyoter)
- 79: અગણયાએંસી (aganayensi)
- 80: એંસી (ensi)
- 81: એક્યાસી (ekyasi)
- 82: બ્યાસી (byasi)
- 83: ત્યાસી (tyasi)
- 84: ચોર્યાસી (choryasi)
- 85: પંચાસી (panchasi)
- 86: છ્યાસી (chhyasi)
- 87: સિત્યાસી (sityasi)
- 88: ઇઠ્યાસી (ithyasi)
- 89: નેવ્યાસી (nevyasi)
- 90: નેવું (nevu)
- 91: એકાણું (ekanu)
- 92: બાણું (banu)
- 93: ત્રાણું (tranu)
- 94: ચોરાણું (choranu)
- 95: પંચાણું (panchanu)
- 96: છન્નું (chhannu)
- 97: સત્તાણું (sattanu)
- 98: અઠ્ઠાણું (atthanu)
- 99: નવ્વાણું (navvanu)
