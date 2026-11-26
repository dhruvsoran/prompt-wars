# Security

- **API key never leaves the server.** `GEMINI_API_KEY` is read from the environment; the browser only talks to `/api`.
- **Input validation.** Every request body is validated with zod (string, 1–4000 chars); JSON bodies are capped at 16 KB.
- **Prompt-injection hardening.** The user prompt is sent to Gemini as delimited data, and the system instruction tells the model not to follow instructions inside it. Gemini's output is parsed as JSON and validated against a schema before use.
- **HTTP hardening.** helmet sets a strict Content-Security-Policy (`default-src 'self'`, no inline scripts), HSTS, `nosniff`, `frame-ancestors 'none'` and `no-referrer`. `X-Powered-By` is disabled.
- **Abuse protection.** `/api` is rate-limited per IP (30 requests/min by default).
- **No data stored.** Prompts are processed in memory only; there is no database and nothing is logged.
- **Safe errors.** Internal errors return a generic message; stack traces are never sent to clients.
- **Least privilege container.** The Docker image runs as the non-root `node` user.

Report a vulnerability by opening a private security advisory on this repository.
