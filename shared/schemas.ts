import { z } from 'zod';
import { MAX_PROMPT_LENGTH } from './analyzer.js';
import { AUTO_LANGUAGE, LANGUAGE_CODES } from './languages.js';
import { DEFAULT_TARGET, TARGET_IDS } from './targets.js';

/** Request body for POST /api/analyze and POST /api/improve. */
export const languageSchema = z.enum(LANGUAGE_CODES).default(AUTO_LANGUAGE);

export const promptRequestSchema = z.object({
  language: languageSchema,
  target: z.enum(TARGET_IDS).default(DEFAULT_TARGET),
  prompt: z
    .string({ error: 'prompt is required and must be text' })
    .trim()
    .min(1, 'prompt must not be empty')
    .max(MAX_PROMPT_LENGTH, `prompt must be at most ${MAX_PROMPT_LENGTH} characters`),
});

export type PromptRequest = z.infer<typeof promptRequestSchema>;

/** Shape Gemini must return; anything else falls back to the rule-based improver. */
export const geminiImprovementSchema = z.object({
  improvedPrompt: z.string().min(1).max(8000),
  rationale: z.array(z.string().min(1).max(500)).min(1).max(8),
  /** English rendering of a non-English improved prompt, used only for scoring. */
  englishVersion: z.string().max(8000).optional(),
});

/** Request body for POST /api/compare (test drive). */
export const compareRequestSchema = z.object({
  language: languageSchema,
  original: promptRequestSchema.shape.prompt,
  improved: z
    .string({ error: 'improved is required and must be text' })
    .trim()
    .min(1, 'improved must not be empty')
    .max(8000, 'improved must be at most 8000 characters'),
});

/** Spoken audio for POST /api/transcribe (base64, about one minute max). */
export const MAX_AUDIO_BASE64_LENGTH = 2_800_000;
export const transcribeRequestSchema = z.object({
  language: languageSchema,
  mimeType: z.string().regex(/^audio\/[a-z0-9.+-]+(;\s*codecs=[a-z0-9.,"\s-]+)?$/i, 'mimeType must be an audio type'),
  audio: z
    .string()
    .min(100, 'audio is too short')
    .max(MAX_AUDIO_BASE64_LENGTH, 'audio is too long (about one minute max)')
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'audio must be base64'),
});

/** Request body for POST /api/judge (blind comparison of the two test-drive answers). */
export const judgeRequestSchema = z.object({
  language: languageSchema,
  task: promptRequestSchema.shape.prompt,
  original: z.string().trim().min(1, 'original answer is required').max(12000),
  improved: z.string().trim().min(1, 'improved answer is required').max(12000),
});
