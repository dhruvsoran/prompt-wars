/**
 * Express application factory. Kept separate from the listener so it can be
 * tested with supertest and given a fake improver.
 */
import path from 'node:path';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { analyzePrompt } from '../shared/analyzer.js';
import { PROMPT_PATTERNS } from '../shared/patterns.js';
import { compareRequestSchema, judgeRequestSchema, promptRequestSchema, transcribeRequestSchema } from '../shared/schemas.js';
import { verifyImprovement } from '../shared/verify.js';
import type { Improver } from './gemini.js';
import { describeGeminiError } from './models.js';
import type { AnswerRunner } from './runner.js';
import type { Judge } from './judge.js';
import type { ProbeResult } from './probe.js';
import type { Transcriber } from './transcriber.js';
import type { UiTranslator } from './uiTranslator.js';
import { LANGUAGES } from '../shared/languages.js';
import { UI_STRINGS_VERSION } from '../shared/uiStrings.js';

export interface AppOptions {
  improver: Improver;
  /** Runs prompts for the side-by-side test drive. Omit to disable it. */
  runner?: AnswerRunner;
  /** Turns recorded speech into prompt text. Omit to disable voice input. */
  transcriber?: Transcriber;
  /** Blindly compares the two test-drive answers. Omit to disable the judge. */
  judge?: Judge;
  /** Live Gemini check for GET /api/health/gemini. */
  probe?: { check(): Promise<ProbeResult> };
  /** Translates the interface for GET /api/ui/:language. */
  uiTranslator?: UiTranslator;
  /** Directory with the built front-end. Omit to serve the API only. */
  staticDir?: string;
  /** Requests per minute per IP for /api. */
  rateLimitPerMinute?: number;
}

export function createApp({
  improver,
  runner,
  transcriber,
  judge,
  probe,
  uiTranslator,
  staticDir,
  rateLimitPerMinute = 30,
}: AppOptions): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Cloud Run / reverse proxies set X-Forwarded-For.

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  // Only this site may use the microphone (voice input); camera, location and payments are off.
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()');
    next();
  });
  app.use(compression());
  // Small JSON bodies everywhere, except recorded audio which gets its own larger limit.
  const smallJson = express.json({ limit: '16kb' });
  const ownParser = new Set(['/api/transcribe', '/api/judge']);
  app.use((req, res, next) => (ownParser.has(req.path) ? next() : smallJson(req, res, next)));

  const api = express.Router();
  api.use(
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitPerMinute,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'Too many requests, please try again in a minute.' },
    }),
  );

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', testDrive: Boolean(runner?.available), voice: Boolean(transcriber?.available), judge: Boolean(judge?.available) });
  });

  api.get('/health/gemini', async (_req, res) => {
    const result = probe ? await probe.check() : { configured: false, ok: false, error: 'Gemini check is not available.' };
    res.set('Cache-Control', 'no-store');
    res.status(result.ok ? 200 : 503).json(result);
  });

  api.get('/ui/:language', async (req, res) => {
    const code = req.params.language;
    if (code === 'en' || !LANGUAGES.some((language) => language.code === code)) {
      res.status(400).json({ error: 'Unsupported language' });
      return;
    }
    if (!uiTranslator?.available) {
      res.status(503).json({ error: 'Site translation needs a Gemini API key on the server.' });
      return;
    }
    try {
      const strings = await uiTranslator.translate(code);
      res.set('Cache-Control', 'public, max-age=86400');
      res.json({ language: code, version: UI_STRINGS_VERSION, strings });
    } catch (error) {
      console.warn(`UI translation failed: ${(error as Error).message}`);
      res.status(502).json({ error: describeGeminiError(error) });
    }
  });

  api.get('/patterns', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600');
    res.json({ patterns: PROMPT_PATTERNS });
  });

  api.post('/analyze', (req, res) => {
    const parsed = promptRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }
    res.json(analyzePrompt(parsed.data.prompt));
  });

  api.post('/improve', async (req, res, next) => {
    const parsed = promptRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }
    try {
      const improvement = await improver.improve(parsed.data.prompt, parsed.data.language, parsed.data.target);
      res.json(verifyImprovement(parsed.data.prompt, improvement));
    } catch (error) {
      next(error);
    }
  });

  api.post('/compare', async (req, res) => {
    const parsed = compareRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }
    if (!runner?.available) {
      res.status(503).json({ error: 'Test drive needs a Gemini API key on the server.' });
      return;
    }
    try {
      const { language } = parsed.data;
      const [original, improved] = await Promise.all([runner.run(parsed.data.original, language), runner.run(parsed.data.improved, language)]);
      res.json({ original, improved });
    } catch (error) {
      console.warn(`Test drive failed: ${(error as Error).message}`);
      res.status(502).json({ error: describeGeminiError(error) });
    }
  });

  api.post('/judge', express.json({ limit: '64kb' }), async (req, res) => {
    const parsed = judgeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }
    if (!judge?.available) {
      res.status(503).json({ error: 'The judge needs a Gemini API key on the server.' });
      return;
    }
    try {
      const { task, original, improved, language } = parsed.data;
      res.json(await judge.judge(task, original, improved, language));
    } catch (error) {
      console.warn(`Judge failed: ${(error as Error).message}`);
      res.status(502).json({ error: describeGeminiError(error) });
    }
  });

  api.post('/transcribe', express.json({ limit: '3mb' }), async (req, res) => {
    const parsed = transcribeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' });
      return;
    }
    if (!transcriber?.available) {
      res.status(503).json({ error: 'Voice input needs a Gemini API key on the server.' });
      return;
    }
    try {
      const text = await transcriber.transcribe(parsed.data.audio, parsed.data.mimeType, parsed.data.language);
      res.json({ text });
    } catch (error) {
      console.warn(`Transcription failed: ${(error as Error).message}`);
      res.status(502).json({ error: describeGeminiError(error) });
    }
  });

  api.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use('/api', api);

  if (staticDir) {
    app.use(express.static(staticDir, { maxAge: '1y', immutable: true, index: false }));
    app.get('*', (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  // Body-parser errors (malformed JSON, payload too large) and anything unexpected.
  app.use((error: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    const status = error.status && error.status >= 400 && error.status < 500 ? error.status : 500;
    if (status === 500) console.error(error);
    const message = status === 413 ? 'Request is too large' : 'Invalid request body';
    res.status(status).json({ error: status === 500 ? 'Internal server error' : message });
  });

  return app;
}
