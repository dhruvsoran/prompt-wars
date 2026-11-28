/**
 * GET /api/health/gemini: a tiny live call that reports whether Gemini works
 * with the configured key, which model answered and how fast. It never
 * returns the key or raw provider errors.
 */
import { type GenerateContentClient } from './gemini.js';
import { describeGeminiError, ModelRouter } from './models.js';
import { withTimeout } from './utils.js';

export interface ProbeResult {
  configured: boolean;
  ok: boolean;
  model?: string;
  latencyMs?: number;
  error?: string;
}

const PROBE_TTL_MS = 30_000;
const PROBE_TIMEOUT_MS = 20_000;

export class GeminiProbe {
  private readonly router: ModelRouter | null;
  private last: { at: number; result: ProbeResult } | null = null;

  constructor(
    client: GenerateContentClient | null,
    models: string | readonly string[],
    private readonly now: () => number = Date.now,
  ) {
    this.router = client ? new ModelRouter(client, models) : null;
  }

  async check(): Promise<ProbeResult> {
    if (!this.router) return { configured: false, ok: false, error: 'GEMINI_API_KEY is not set on the server.' };
    if (this.last && this.now() - this.last.at < PROBE_TTL_MS) return this.last.result;

    const started = this.now();
    let result: ProbeResult;
    try {
      await withTimeout(this.router.generate({ contents: 'Reply with the single word OK.', config: { temperature: 0 } }), PROBE_TIMEOUT_MS);
      result = { configured: true, ok: true, model: this.router.model, latencyMs: this.now() - started };
    } catch (error) {
      result = { configured: true, ok: false, error: describeGeminiError(error) };
    }
    this.last = { at: this.now(), result };
    return result;
  }
}
