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

Run `npm run sarvam:smoke` with a server-side API key to check TTS, STT and chat. It skips without a key. Sarvam's REST documentation lists WAV, MP3, AAC, AIFF, OGG/Opus, FLAC, MP4/M4A, AMR, WMA, WebM and PCM; it supports `hi-IN`, `en-IN` and `gu-IN`. The app exposes Hindi and English only. REST STT has a 30-second limit and TTS returns base64 WAV in `audios`. Defaults and request shapes follow [STT](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert) and [chat](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) documentation.
