/**
 * "Test drive": runs a prompt through Gemini and returns the answer, so the
 * original and improved prompts can be compared side by side.
 *
 * Answers are short (token-capped), time-limited and cached.
 */
import { type GenerateContentClient } from './gemini.js';
import { languageName } from '../shared/languages.js';
import { ModelRouter } from './models.js';
import { LruCache, withTimeout } from './utils.js';

export interface AnswerRunner {
  readonly available: boolean;
  run(prompt: string, language?: string): Promise<string>;
}

export class RunnerUnavailableError extends Error {
  constructor() {
    super('Live answers need GEMINI_API_KEY on the server.');
  }
}

const RUN_TIMEOUT_MS = 20_000;
const CACHE_LIMIT = 50;

/** Same instruction for both prompts, so the comparison is fair and answers stay readable. */
export const ANSWER_INSTRUCTION = 'Answer helpfully and concisely in under 150 words. Use plain text or simple bullet points.';

export function answerInstruction(language?: string): string {
  const name = languageName(language);
  return name ? `${ANSWER_INSTRUCTION} Answer in ${name}.` : ANSWER_INSTRUCTION;
}

export class GeminiAnswerRunner implements AnswerRunner {
  private readonly cache = new LruCache<string>(CACHE_LIMIT);
  private readonly router: ModelRouter | null;

  constructor(
    client: GenerateContentClient | null,
    models: string | readonly string[],
    private readonly timeoutMs: number = RUN_TIMEOUT_MS,
  ) {
    this.router = client ? new ModelRouter(client, models) : null;
  }

  get available(): boolean {
    return this.router !== null;
  }

  async run(prompt: string, language?: string): Promise<string> {
    if (!this.router) throw new RunnerUnavailableError();

    const key = `${language ?? 'auto'}\u0000${prompt}`;
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;

    const response = await withTimeout(
      this.router.generate({
        contents: prompt,
        config: { systemInstruction: answerInstruction(language), temperature: 0.7 },
      }),
      this.timeoutMs,
    );
    const answer = response.text?.trim();
    if (!answer) throw new Error('Gemini returned an empty answer');
    this.cache.set(key, answer);
    return answer;
  }
}
