/**
 * Translates the whole interface into a chosen language with Gemini, once
 * per language, then serves it from memory. Concurrent requests for the same
 * language share one Gemini call.
 */
import { findLanguage } from '../shared/languages.js';
import { mergeTranslation, UI_STRINGS, type UiDictionary } from '../shared/uiStrings.js';
import { type GenerateContentClient } from './gemini.js';
import { parseModelJson } from './json.js';
import { ModelRouter } from './models.js';
import { withTimeout } from './utils.js';

export interface UiTranslator {
  readonly available: boolean;
  translate(language: string): Promise<UiDictionary>;
}

const TRANSLATE_TIMEOUT_MS = 45_000;

export function translateInstruction(languageName: string, script: string): string {
  return [
    `Translate the values of this JSON object into ${languageName}, written in the ${script} script, for a website interface.`,
    'Keep every key exactly as it is. Keep placeholders in curly braces, such as {count}, exactly unchanged.',
    'Keep these names in English: PromptForge, Prithv-E, Google, Gemini, ChatGPT, Claude, Midjourney, DALL·E, Imagen, JSON, AI, A/B, X-ray.',
    'Use short, natural, friendly wording that a student would understand. Return the JSON object only.',
  ].join(' ');
}

export class GeminiUiTranslator implements UiTranslator {
  private readonly router: ModelRouter | null;
  private readonly done = new Map<string, UiDictionary>();
  private readonly pending = new Map<string, Promise<UiDictionary>>();

  constructor(
    client: GenerateContentClient | null,
    models: string | readonly string[],
    private readonly timeoutMs: number = TRANSLATE_TIMEOUT_MS,
  ) {
    this.router = client ? new ModelRouter(client, models) : null;
  }

  get available(): boolean {
    return this.router !== null;
  }

  async translate(language: string): Promise<UiDictionary> {
    const picked = findLanguage(language);
    if (!picked || picked.code === 'en') return { ...UI_STRINGS };
    if (!this.router) throw new Error('Translation needs GEMINI_API_KEY on the server.');

    const cached = this.done.get(picked.code);
    if (cached) return cached;
    const inFlight = this.pending.get(picked.code);
    if (inFlight) return inFlight;

    const router = this.router;
    const job = (async () => {
      const response = await withTimeout(
        router.generate({
          contents: JSON.stringify(UI_STRINGS),
          config: { systemInstruction: translateInstruction(picked.name, picked.script), responseMimeType: 'application/json', temperature: 0.2 },
        }),
        this.timeoutMs,
      );
      const parsed = parseModelJson(response.text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Translation was not a JSON object');
      const dictionary = mergeTranslation(parsed as Record<string, unknown>);
      this.done.set(picked.code, dictionary);
      return dictionary;
    })();

    this.pending.set(picked.code, job);
    try {
      return await job;
    } finally {
      this.pending.delete(picked.code);
    }
  }
}
