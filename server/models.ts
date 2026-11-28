/**
 * Model selection with automatic fallback.
 *
 * Google retires and re-routes Gemini model names over time, and some API keys
 * cannot reach older models. We try a list of current Flash models in order,
 * skip any that report "not found", and remember the first one that works.
 */
import type { GenerateContentClient } from './gemini.js';

type Request = Parameters<GenerateContentClient['generateContent']>[0];

export const DEFAULT_MODELS: readonly string[] = ['gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash'];

/** Lighter models first: used where speed matters more than depth (test drive, speech). */
export const FAST_MODELS: readonly string[] = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', ...DEFAULT_MODELS];

/** GEMINI_FAST_MODEL (if set) is tried first, then the fast defaults. */
export function fastModelsFromEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  const custom = env.GEMINI_FAST_MODEL?.trim();
  return custom ? [custom, ...FAST_MODELS.filter((model) => model !== custom)] : [...FAST_MODELS];
}

/** GEMINI_MODEL (if set) is tried first, then the defaults. */
export function modelsFromEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  const custom = env.GEMINI_MODEL?.trim();
  return custom ? [custom, ...DEFAULT_MODELS.filter((model) => model !== custom)] : [...DEFAULT_MODELS];
}

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : undefined;
}

/** True when the error means "this model name is not available to this key". */
export function isModelUnavailable(error: unknown): boolean {
  if (statusOf(error) === 404) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /not[ _]?found|no longer available|is not supported for generatecontent|unknown model/i.test(message);
}

/** A short, safe explanation of a Gemini failure that can be shown to users. */
export function describeGeminiError(error: unknown): string {
  const status = statusOf(error);
  const message = error instanceof Error ? error.message : String(error);
  if (status === 429 || /quota|rate limit|resource[ _]exhausted/i.test(message)) {
    return 'Gemini rate limit reached. Wait about a minute and try again.';
  }
  if (status === 401 || status === 403 || /api key|permission/i.test(message)) {
    return 'The Gemini API key was rejected. Check GEMINI_API_KEY on the server.';
  }
  if (/timed out/i.test(message)) return 'Gemini took too long to answer. Please try again.';
  if (isModelUnavailable(error)) return 'No Gemini model is available for this API key.';
  return 'Gemini could not answer right now. Please try again in a moment.';
}

export class ModelRouter {
  private active = 0;
  private readonly models: string[];

  constructor(
    private readonly client: GenerateContentClient,
    models: string | readonly string[],
  ) {
    this.models = typeof models === 'string' ? [models] : [...models];
    if (this.models.length === 0) throw new Error('At least one model is required');
  }

  /** The model that last succeeded (or will be tried first). */
  get model(): string {
    return this.models[this.active] as string;
  }

  async generate(request: Omit<Request, 'model'>): Promise<{ text?: string }> {
    let lastError: unknown;
    for (let index = this.active; index < this.models.length; index += 1) {
      try {
        const response = await this.client.generateContent({ ...request, model: this.models[index] as string });
        this.active = index;
        return response;
      } catch (error) {
        lastError = error;
        if (!isModelUnavailable(error)) throw error;
      }
    }
    throw lastError;
  }
}
