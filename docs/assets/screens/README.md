# Screenshot evidence

Speech input in these captures is simulated by a scripted stand-in for the browser's speech recognition; the application code ran unchanged. Transcripts shown are scripted, not real children's speech. Teacher screens use the labelled Demo class.

Run `npm run screens:capture` with Node 22 or newer, Docker Compose, and desktop Chrome or Edge. The default uses an isolated keyless clone of committed HEAD. `npm run screens:capture -- --base http://localhost:3000` uses an existing instance only if `/api/config` reports keyless speech and rules. A clean browser profile is used and removed.

| File | Route | CSS viewport, pixel scale | What it shows |
| --- | --- | --- | --- |
| `home.png` | `/` | 1280 x 800, 2x | Landing page, captured separately from the screenshot script. |
| `student-question.png` | `/student` | 390 x 844, 2x | First question and mic control. The idle microphone glyph appears as a tiny mark in this headless rendering; retake in desktop Chrome on Windows. |
| `student-confirm.png` | `/student` | 390 x 844, 2x | Confirmation of scripted answer 24. |
| `student-followup.png` | `/student` | 390 x 844, 2x | Borrowing follow-up. The listening icon is a recognisable microphone. |
| `student-review.png` | `/student` | 390 x 844, 2x | Teacher review after two scripted silent responses. |
| `teacher-demo.png` | `/teacher` | 1280 x 1070, 2x | Labelled synthetic class and all seven cards. Height is measured at capture and can vary. |
| `teacher-drawer.png` | `/teacher` | 1280 x 2600, 2x | Demo override made in Regrouping; the student moves to Tens and ones, where the AI/teacher disagreement is visible. The full drawer exceeds the height cap and is cut off. |
| `presenter.png` | `/demo?clean=1` | 1440 x 900, 2x | Shortcut 2 uses labelled presenter demo input; caption shows the real rules result. The teacher pane is internally scrollable. |

The impact panel is deliberately not captured: a synthetic interaction must not be represented as evidence from real live sessions. The earlier `student-start-en.png`, `student-start-hi.png`, and `student-finished.png` are older 1x captures, not produced by this tool.

The tool checks the required and forbidden DOM text, PNG dimensions and file size, and that each image is not blank. These checks do not prove that every glyph is legible or that all content fits; review each image before use. The live drawer exceeds the 2600 CSS-pixel capture cap, so its screenshot is not a full-content image. No names, actual child recordings, .env contents, local paths, or usernames were intentionally included.
