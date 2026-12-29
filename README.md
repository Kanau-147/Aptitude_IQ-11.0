# AptitudeIQ

AptitudeIQ is a student aptitude learning and assessment web app. The interface includes Study Materials, an AI tutor, Daily Practice, timed challenges, GATE practice, Make It Fail, and saved results.

## Start locally

Install Node.js 24 or later. Extract the full project and run `START-WINDOWS.cmd`, then open http://localhost:3000. The first run installs dependencies. Use `npm run lint`, `npm test`, and `npm run build` to check the project.

## Student workflow

Create an account, read a guide or ask the tutor, complete a Daily Practice session, and take a timed challenge. Challenges offer 10, 15, 20, or 30 questions according to the selected duration. GATE practice offers mixed and focused tracks. An AI author creates each question and a separate review call checks its answer before the exam starts. Accepted questions stay in place while missing slots are retried. If preparation stops early, a retry with the same category, track, and duration resumes its verified questions for up to 24 hours. The preparation screen shows the verified count.

For a reliable demonstration, select **Create a fresh challenge** on assessment setup. This creates a full timed challenge immediately from the included checked question catalog, with worked solutions shown after submission. It works without an AI provider and covers quantitative, reasoning, puzzle, verbal, mixed, and GATE tracks. The 49 subject and topic pairs each have at least 50 offline questions. The topic picker can fill a 30-question challenge entirely from the selected topic. AI-generated challenges remain available as a separate option. `rag_aptitude_solver/data/offline_challenge_expansion.json` contains 2,450 original practice variations from five problem types per topic. `tools/build_offline_bank.py` deterministically regenerates that file and checks IDs, counts, and answer formats.

After submission, the app grades against saved answer keys and shows worked solutions. Students can report a problematic question from the result review. The Learning Lab uses past accuracy, recent answers, and time since practice to recommend up to three Daily Practice topics. Daily completion is saved per account and UTC day. Make It Fail has built-in reasoning cases and an optional AI review for a student's own question.

## Monitoring

A monitored challenge requires a camera, microphone, and fullscreen browser support. The browser estimates head direction with MediaPipe and measures sound volume with Web Audio. Look-away is reported after one continuous second beyond the calibrated head-angle threshold. Missing or multiple faces also use one second. The default quiet-room audio threshold is 0.009 RMS; sound above the selected threshold for about half a second raises a warning. This detects sound, not speech identity, and microphone noise can cause false warnings. There is a one-second cooldown between warnings. The third recorded warning submits the exam. The app saves warning types and times with the attempt.

## AI providers

Configure provider settings in the server environment or local `.env`. The default order is Gemini, Ollama, OpenRouter, and Mistral. Ollama local mode uses `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL` for a model installed on the same computer. Local Ollama needs no API key. A Render instance cannot reach a model on your PC through localhost. To connect a hosted Ollama API, set `OLLAMA_API_KEY` and a supported `OLLAMA_MODEL` in Render Environment.

The tutor retrieves relevant passages from Markdown guides and sends them with the question to a configured AI provider. AI features need a reachable model. Built-in Make It Fail cases, study guides, exam history, and score review remain available when providers are unavailable.

## Storage

Local data uses SQLite in `.runtime_data` unless `DATA_DIR` is set. Hosted persistent storage uses `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Keep provider and database credentials in environment settings. Existing student and exam records in the database remain available when upgrading.

## Project files

`src/App.tsx` controls navigation and exams. `src/Learning.tsx` controls student practice. `src/useProctor.ts` controls monitoring. `gate.ts` creates and verifies questions. `assessments.ts` saves attempts and reports. `learning.ts` serves Learning Lab data. `failureLab.ts` serves Make It Fail. `server.ts` handles accounts, study material retrieval, the tutor, provider fallback, and storage. `rag_aptitude_solver/knowledge_base` holds the study guides.
