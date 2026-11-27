# Dependencies and failure modes

| Dependency | Used for | Failure and what the child / teacher sees |
| --- | --- | --- |
| Browser speech recognition | Keyless speech-to-text; availability and network use depend on browser. | If unavailable or permission is denied, the child sees the microphone help and Demo voices; teacher sees only results actually saved. |
| Browser speech synthesis | Keyless question and feedback playback. | Speech may be unavailable; the child can still read the screen and use available inputs. The teacher sees stored text. |
| Sarvam STT | Optional keyed audio transcription. | The adapter falls back to browser recognition; if that fails, the child can use Demo voices. Teacher sees the resulting transcript. |
| Sarvam TTS | Optional keyed spoken prompts. | The adapter falls back to browser synthesis; text remains visible. Teacher sees stored text. |
| Sarvam chat | Optional refinement of rules review/place-value results when configured. | Invalid, slow or failed calls fall back to rules. The child continues; teacher sees the rules result. |
| Microphone | Recording spoken answers. | Missing or denied access leads to microphone help and Demo voices; teacher can see the resulting demo-input transcript if a live session is saved. |
| Network | Sarvam and server API calls; some browser speech engines may also require it. | Offline skips server speech and uses local rules. Browser speech availability varies; Demo voices remain available. Teacher sees locally saved sessions. |
| Teacher review | Checks likely reasons and supplies labels for evaluation export. | Without teacher labels, there are no labelled answers to export; the class map still shows the system's likely reasons. The child proceeds as usual. |
| localStorage | Saves sessions and teacher labels in the browser. | Storage exceptions fall back to memory; data may disappear on reload and cross-tab updates may not persist. The child can proceed; the teacher may not see sessions in another tab. |

The server also requires the running app, Node and, for Docker quickstart, a working Docker installation. Browser and provider behaviour outside this repository is not guaranteed.
