# ⚒ PromptForge by Prithv-E: AI Prompt Coach

PromptForge helps people **understand prompts, use AI tools effectively and get better results from them**. Paste any prompt and PromptForge:
LIVE : https://prompt-wars-s0bq.onrender.com/

1. **Scores it (0–100)** on the six building blocks of effective prompting: role, task, context, constraints, output format and examples.
2. **Explains what is missing**, with prioritised, plain-English fixes.
3. **Rewrites it with Google Gemini** (`gemini-3.5-flash`, with automatic fallback to other current Flash models) into a stronger, structured prompt, then re-scores it so you can see the improvement.
4. **Test drive:** sends the original and the improved prompt to Gemini and shows both answers **side by side**, proving the better prompt gives a better answer.
5. **Prompt X-ray:** highlights, live, the exact words that count as role, task, context, constraints, format, examples or vague wording.
6. **Radar chart** of the six building blocks, plus a live "heat" gauge that rises from cold steel to white-hot as you type.
7. **Any language, by typing or by voice:** pick from 12 Indian languages (Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Urdu, Assamese) plus English, Spanish, French, German, Japanese, Chinese and Arabic. Press **Speak** to dictate a prompt in any language; Gemini transcribes it in the language's own script (works in every browser, including Brave and Firefox).
8. **Fast by design:** lighter Gemini Flash-Lite models for test drives and speech, short outputs, a 12-second limit before the instant built-in coach takes over, a live seconds counter, and the server is woken as soon as the page opens.
9. **Optimise for** ChatGPT, Google Gemini, Claude or image generators (Midjourney, DALL·E, Imagen), then **open the result in ChatGPT, Claude or Gemini** in one click.
10. Offers a **one-click library of proven prompt patterns**: persona, step-by-step reasoning, few-shot, structured JSON, clarifying questions and self-critique.

If Gemini is unavailable (no key, quota, timeout), a deterministic rule engine produces the rewrite, so the app always works.

## Why not just ask ChatGPT? The Forge pipeline

A chatbot gives you **one rewrite and asks you to trust it**. PromptForge runs a **five-stage, self-checking pipeline**, and every stage is visible on screen with its result and timing:

| #   | Stage           | What happens                                                                                                                                                        | Why it matters                                                        |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1   | **Analyse**     | Deterministic scoring of 6 building blocks, in the browser, on every keystroke (no network)                                                                         | Measurable and repeatable: the same prompt always gets the same score |
| 2   | **Rewrite**     | Gemini rewrites the prompt in any of 19 languages (typed or spoken)                                                                                                 | Uses AI where it adds the most value                                  |
| 3   | **Verify**      | A quality gate re-scores the rewrite; if it is not better than the original it is **rejected** and a verified rewrite is used                                       | Users never get a worse prompt                                        |
| 4   | **Test drive**  | Both prompts run on Gemini in parallel                                                                                                                              | Shows real answers, not promises                                      |
| 5   | **Blind judge** | A separate Gemini call scores both answers on relevance, specificity, structure and usefulness, with the **order shuffled** so it cannot know which prompt is which | Evidence the improvement is real, without position bias               |

> ChatGPT rewrites. PromptForge rewrites, **verifies, A/B tests and blindly judges**: measured, not guessed.

---

## Problem statement alignment

> **Challenge: PromptWars – AI Prompt Challenge.** _"Participants will take part in an online AI and prompt-based challenge… They will demonstrate their ability to understand prompts, use AI tools effectively, think creatively, and solve assigned tasks."_

| Challenge requirement                     | How PromptForge delivers it                                                                                                                                   | Where in the code                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Understand prompts**                    | Analyses any prompt against 6 weighted prompt-engineering dimensions, detects vague wording, and X-rays the exact words behind each score                     | `shared/analyzer.ts`, `src/components/PromptXray.tsx`                        |
| **Use AI tools effectively**              | Uses Google Gemini through the official `@google/genai` SDK, with a system instruction, JSON-mode output, schema validation, timeout, caching and fallback    | `server/gemini.ts`                                                           |
| **Use AI tools effectively (multimodal)** | Voice prompts in any language: recorded audio is transcribed by Gemini, and rewrites and answers follow the chosen language                                   | `server/transcriber.ts`, `src/hooks/useVoiceInput.ts`, `shared/languages.ts` |
| **Think creatively**                      | A pattern library of 6 advanced prompting techniques applied in one click; before/after scoring makes prompt quality visible                                  | `shared/patterns.ts`, `src/components/PatternLibrary.tsx`                    |
| **Solve assigned tasks**                  | Turns a rough idea into a ready-to-use prompt for any task, explains every change, and test-drives both prompts so the improvement is visible in real answers | `shared/improver.ts`, `server/runner.ts`, `src/components/TestDrive.tsx`     |
| **AI and prompt-based**                   | The product is itself an AI prompt-engineering tool, built with AI-assisted development                                                                       | whole repo                                                                   |

---

## Quick start

```bash
npm install
cp .env.example .env        # optional: add GEMINI_API_KEY from https://aistudio.google.com/apikey
npm run dev                 # web on http://localhost:5173, API on :8080
```

Production:

```bash
npm run build
NODE_ENV=production GEMINI_API_KEY=your_key npm start   # serves app + API on :8080
```

### Deploy to Google Cloud Run

```bash
gcloud run deploy promptforge --source . --region asia-south1 \
  --allow-unauthenticated --set-env-vars GEMINI_API_KEY=your_key
```

## Architecture

```
Browser (React + TypeScript)
  ├─ Instant local analysis (shared/analyzer.ts, no network round trip)
  ├─ POST /api/improve ──► Express API (helmet, rate limit, zod validation)
  │                          └─ GeminiImprover ──► Google Gemini (JSON mode)
  │                               └─ fallback: rule-based improver
  ├─ POST /api/compare ──► GeminiAnswerRunner ──► Gemini Flash-Lite (both prompts in parallel, cached)
  ├─ POST /api/transcribe ──► GeminiTranscriber ──► Gemini Flash-Lite (audio → text, any language)
  └─ POST /api/judge ──► GeminiJudge ──► Gemini Flash-Lite (blind, shuffled, schema-validated verdict)
  (POST /api/improve also runs shared/verify.ts, the quality gate)
```

- **`shared/`**: pure, framework-free logic (analyser, improver, patterns, schemas), used by both client and server.
- **`server/`**: Express app factory (`app.ts`), Gemini improver (`gemini.ts`), test-drive runner (`runner.ts`), shared cache/timeout helpers (`utils.ts`) and entry point (`index.ts`).
- **`src/`**: accessible React UI; state lives in hooks (`usePromptForge`, `useCountUp`) so components stay presentational.

## Quality

| Area              | What was done                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Testing**       | 214 tests with Vitest: unit (analyser, improver, patterns), service (Gemini success, malformed JSON, wrong schema, errors, timeout, caching, LRU eviction), API integration with supertest (validation, 400/404/413/429/500, security headers, static hosting) and UI tests with Testing Library plus **axe-core accessibility audits**. About 99% line coverage. Run `npm test` or `npm run test:coverage`.                                            |
| **Security**      | Server-only API key, zod validation, 16 KB body limit, prompt-injection-resistant Gemini call, schema-validated model output, strict CSP and helmet headers, rate limiting, no data storage, generic error messages, non-root Docker image, `npm audit` reports 0 vulnerabilities. See [SECURITY.md](SECURITY.md).                                                                                                                                      |
| **Efficiency**    | Analysis runs instantly in the browser. Gemini responses are LRU-cached. The JS bundle is about 50 KB gzipped, with gzip compression and immutable caching for hashed assets. There are only 8 runtime dependencies, and Gemini calls have a 15-second timeout.                                                                                                                                                                                         |
| **Accessibility** | WCAG 2.1 AA: skip link, semantic landmarks, one `h1` and a logical heading order, labelled form controls with `aria-describedby`, `role="alert"` errors, an `aria-live` status region, visible focus rings, 44 px touch targets, AA colour contrast in light and dark mode, `prefers-reduced-motion` support, keyboard-scrollable output and state that never relies on colour alone. Enforced by `eslint-plugin-jsx-a11y` (strict) and axe-core tests. |
| **Code quality**  | Strict TypeScript (`noUncheckedIndexedAccess`), ESLint with typescript-eslint, a pure core separated from I/O, dependency injection for testability, and GitHub Actions CI (lint, typecheck, test, build, audit).                                                                                                                                                                                                                                       |

## Graftcode add-on

The core engine (scoring, X-ray, rule-based rewrite, quality gate and techniques) is also published as a service on **Graftcode Gateway**, so other apps in any language can call it like a local function. See [graftcode/README.md](graftcode/README.md). The Graftcode Project Key is supplied at runtime through `GRAFTCODE_PROJECT_KEY` and is never committed.

## Health checks

- `GET /api/health`: liveness and which Gemini features are configured.
- `GET /api/health/gemini`: a live, cached Gemini call that reports whether the key works, which model answered and how fast (never exposes the key).

## Scripts

| Command                 | Purpose                                |
| ----------------------- | -------------------------------------- |
| `npm run dev`           | Run web and API in watch mode          |
| `npm test`              | Run the full test suite                |
| `npm run test:coverage` | Tests with a coverage report           |
| `npm run lint`          | ESLint (including accessibility rules) |
| `npm run typecheck`     | Strict TypeScript check                |
| `npm run build`         | Production build of client and server  |

## License

MIT © Dhruv Soran
