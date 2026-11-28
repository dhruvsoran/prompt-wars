import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createClientFromEnv, GeminiImprover } from './gemini.js';
import { fastModelsFromEnv } from './models.js';
import { GeminiProbe } from './probe.js';
import { GeminiJudge } from './judge.js';
import { GeminiAnswerRunner } from './runner.js';
import { GeminiTranscriber } from './transcriber.js';
import { GeminiUiTranslator } from './uiTranslator.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Compiled output lives in dist-server/server, the built client in dist/.
const staticDir = path.resolve(currentDir, '../../dist');
const port = Number(process.env.PORT) || 8080;

const client = createClientFromEnv();
// Flash-Lite first everywhere: it answers in a few seconds; full Flash models are the fallback.
const models = fastModelsFromEnv();
const uiTranslator = new GeminiUiTranslator(client, models);
const app = createApp({
  improver: new GeminiImprover(client, models),
  runner: new GeminiAnswerRunner(client, models),
  transcriber: new GeminiTranscriber(client, models),
  judge: new GeminiJudge(client, models),
  probe: new GeminiProbe(client, models),
  uiTranslator,
  staticDir: process.env.NODE_ENV === 'production' ? staticDir : undefined,
});

const server = app.listen(port, () => {
  const mode = client ? 'Gemini' : 'rule-based fallback (set GEMINI_API_KEY to enable Gemini)';
  console.log(`PromptForge listening on http://localhost:${port} using ${mode}`);
  // Prepare the Hindi interface in the background so the first switch is instant.
  if (client) uiTranslator.translate('hi').catch((error: Error) => console.warn(`Hindi pre-translation skipped: ${error.message}`));
});

const shutdown = (): void => {
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
