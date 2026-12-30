# AptitudeIQ

AptitudeIQ is a student aptitude learning and assessment web app. The interface includes Study Materials, an AI tutor, Daily Practice, timed challenges, GATE practice, Make It Fail, and saved results.

## Start locally

Install Node.js 24 or later. Extract the full project and run `START-WINDOWS.cmd`, then open http://localhost:3000. The first run installs dependencies. Use `npm run lint`, `npm test`, and `npm run build` to check the project.

## Student workflow

Create an account, read a guide or ask the tutor, complete a Daily Practice session, and take a timed challenge. Choose the time limit and question count separately. The default is 10 questions; students can choose 15, 20, 30, 40, or 50. GATE practice offers mixed and focused tracks. The challenge draws checked questions from the local bank without waiting for an AI provider.

Select **Start challenge** on assessment setup. This creates a timed challenge immediately from the included question catalog, with worked solutions shown after submission. It covers quantitative, reasoning, puzzle, verbal, mixed, and GATE tracks. The bank contains 4,165 questions across 49 subject and topic pairs, with at least 81 checked questions per pair, allowing a 50-question challenge focused on one topic. `rag_aptitude_solver/data/offline_challenge_expansion.json` contains 3,920 original practice variations from eight problem types per topic. `tools/build_offline_bank.py` deterministically regenerates that file and checks IDs, counts, and answer formats.

After submission, the app grades against saved answer keys and shows worked solutions. Students can report a problematic question from the result review. The Learning Lab uses past accuracy, recent answers, and time since practice to recommend up to three Daily Practice topics. Daily completion is saved per account and UTC day. Make It Fail has built-in reasoning cases and an optional AI review for a student's own question.

## Monitoring

A monitored challenge requires a camera, microphone, and fullscreen browser support. MediaPipe estimates head turn, vertical direction, sideways tilt, and iris position relative to the eyes after a straight-ahead calibration. A sustained visual signal, missing face, or multiple faces raises a warning after about one second. Web Audio filters microphone input toward speech frequencies; sound above the selected threshold for about half a second raises a warning. The default quiet-room threshold is 0.006 RMS. The app detects sound, not speech identity or intent, and lighting, camera placement, reading movements, and room noise can cause false warnings. One continuous visual or sound episode creates one warning until the signal clears. There is a one-second cooldown between warnings. The third recorded warning submits the exam. The app saves warning types and times with the attempt.

## AI providers

Configure provider settings in the server environment or local `.env`. The default order is Gemini, Ollama, OpenRouter, and Mistral. Ollama local mode uses `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL` for a model installed on the same computer. Local Ollama needs no API key. A Render instance cannot reach a model on your PC through localhost. To connect a hosted Ollama API, set `OLLAMA_API_KEY` and a supported `OLLAMA_MODEL` in Render Environment.

The tutor retrieves relevant passages from Markdown guides and sends them with the question to a configured AI provider. AI features need a reachable model. Built-in Make It Fail cases, study guides, exam history, and score review remain available when providers are unavailable.

## Storage

Local data uses SQLite in `.runtime_data` unless `DATA_DIR` is set. Hosted persistent storage uses `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Keep provider and database credentials in environment settings. Existing student and exam records in the database remain available when upgrading.

## Project files

`src/App.tsx` controls navigation and exams. `src/Learning.tsx` controls student practice. `src/useProctor.ts` controls monitoring. `gate.ts` creates and verifies questions. `assessments.ts` saves attempts and reports. `learning.ts` serves Learning Lab data. `failureLab.ts` serves Make It Fail. `server.ts` handles accounts, study material retrieval, the tutor, provider fallback, and storage. `rag_aptitude_solver/knowledge_base` holds the study guides.
