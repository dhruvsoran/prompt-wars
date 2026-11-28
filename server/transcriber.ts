/**
 * Speech to text with Gemini, so voice input works in every browser
 * (including Brave and Firefox, which lack the Web Speech API) and in any
 * language. The transcript keeps the speaker's language and native script.
 */
import { type GenerateContentClient } from './gemini.js';
import { findLanguage } from '../shared/languages.js';
import { ModelRouter } from './models.js';
import { withTimeout } from './utils.js';

export interface Transcriber {
  readonly available: boolean;
  transcribe(audioBase64: string, mimeType: string, language?: string): Promise<string>;
}

export const TRANSCRIBE_INSTRUCTION = [
  'Transcribe the speech in this audio exactly as spoken, word for word.',
  'Do not translate it and do not summarise it.',
  "Write it in the speaker's own language and that language's native script (for example Devanagari for Hindi, Tamil script for Tamil). Never romanise Indian languages.",
  'If the speaker mixes languages, keep each word in the language it was spoken in.',
  'Return only the transcript text, with no quotes, labels or commentary. If there is no clear speech, return an empty string.',
].join(' ');

/** Adds a hint when the user picked their language, which makes recognition far more reliable. */
export function transcribeInstruction(language?: string): string {
  const picked = findLanguage(language);
  if (!picked) return TRANSCRIBE_INSTRUCTION;
  return `${TRANSCRIBE_INSTRUCTION} The speaker is speaking ${picked.name}. Write the transcript in ${picked.name} using the ${picked.script} script, even if some words sound like English.`;
}

const TRANSCRIBE_TIMEOUT_MS = 20_000;

export class GeminiTranscriber implements Transcriber {
  private readonly router: ModelRouter | null;

  constructor(
    client: GenerateContentClient | null,
    models: string | readonly string[],
    private readonly timeoutMs: number = TRANSCRIBE_TIMEOUT_MS,
  ) {
    this.router = client ? new ModelRouter(client, models) : null;
  }

  get available(): boolean {
    return this.router !== null;
  }

  async transcribe(audioBase64: string, mimeType: string, language?: string): Promise<string> {
    if (!this.router) throw new Error('Voice input needs GEMINI_API_KEY on the server.');
    const response = await withTimeout(
      this.router.generate({
        contents: [
          {
            role: 'user',
            parts: [{ inlineData: { mimeType: mimeType.split(';')[0] as string, data: audioBase64 } }, { text: transcribeInstruction(language) }],
          },
        ],
        config: { temperature: 0 },
      }),
      this.timeoutMs,
    );
    return (response.text ?? '').trim().replace(/^["“]|["”]$/g, '');
  }
}
