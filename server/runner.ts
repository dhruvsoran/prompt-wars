/**
 * "Test drive": runs a prompt through Gemini and returns the answer, so the
 * original and improved prompts can be compared side by side.
 *
 * Answers are short (token-capped), time-limited and cached.
 */
import { type GenerateContentClient } from './gemini.js';
import { LruCache, withTimeout } from './utils.js';

export interface AnswerRunner {
  readonly available: boolean;
  run(prompt: string): Promise<string>;
}

export class RunnerUnavailableError extends Error {
  constructor() {
    super('Live answers need GEMINI_API_KEY on the server.');
  }
}

const RUN_TIMEOUT_MS = 20_000;
const MAX_OUTPUT_TOKENS = 700;
const CACHE_LIMIT = 50;

export class GeminiAnswerRunner implements AnswerRunner {
  private readonly cache = new LruCache<string>(CACHE_LIMIT);

  constructor(
    private readonly client: GenerateContentClient | null,
    private readonly model: string,
    private readonly timeoutMs: number = RUN_TIMEOUT_MS,
  ) {}

  get available(): boolean {
    return this.client !== null;
  }

  async run(prompt: string): Promise<string> {
    if (!this.client) throw new RunnerUnavailableError();

    const cached = this.cache.get(prompt);
    if (cached !== undefined) return cached;

    const response = await withTimeout(
      this.client.generateContent({
        model: this.model,
        contents: prompt,
        // No hidden "thinking" so the whole token budget goes to the visible answer.
        config: { temperature: 0.7, maxOutputTokens: MAX_OUTPUT_TOKENS, thinkingConfig: { thinkingBudget: 0 } },
      }),
      this.timeoutMs,
    );
    const answer = response.text?.trim();
    if (!answer) throw new Error('Gemini returned an empty answer');
    this.cache.set(prompt, answer);
    return answer;
  }
}
