import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createClientFromEnv, GeminiImprover } from './gemini.js';
import { fastModelsFromEnv, modelsFromEnv } from './models.js';
import { GeminiJudge } from './judge.js';
import { GeminiAnswerRunner } from './runner.js';
import { GeminiTranscriber } from './transcriber.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Compiled output lives in dist-server/server, the built client in dist/.
const staticDir = path.resolve(currentDir, '../../dist');
const port = Number(process.env.PORT) || 8080;

const client = createClientFromEnv();
const models = modelsFromEnv();
const app = createApp({
  improver: new GeminiImprover(client, models),
  runner: new GeminiAnswerRunner(client, fastModelsFromEnv()),
  transcriber: new GeminiTranscriber(client, fastModelsFromEnv()),
  judge: new GeminiJudge(client, fastModelsFromEnv()),
  staticDir: process.env.NODE_ENV === 'production' ? staticDir : undefined,
});

const server = app.listen(port, () => {
  const mode = process.env.GEMINI_API_KEY ? 'Gemini' : 'rule-based fallback (set GEMINI_API_KEY to enable Gemini)';
  console.log(`PromptForge listening on http://localhost:${port} using ${mode}`);
});

const shutdown = (): void => {
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
