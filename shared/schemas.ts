import { z } from 'zod';
import { MAX_PROMPT_LENGTH } from './analyzer.js';

/** Request body for POST /api/analyze and POST /api/improve. */
export const promptRequestSchema = z.object({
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
});

/** Request body for POST /api/compare (test drive). */
export const compareRequestSchema = z.object({
  original: promptRequestSchema.shape.prompt,
  improved: z.string({ error: 'improved is required and must be text' }).trim().min(1, 'improved must not be empty').max(8000, 'improved must be at most 8000 characters'),
});
