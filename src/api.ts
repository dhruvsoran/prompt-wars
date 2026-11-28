import type { AnalysisResult } from '../shared/analyzer.js';
import type { Improvement } from '../shared/improver.js';
import type { Verification } from '../shared/verify.js';

export interface ImproveResponse extends Improvement {
  analysis: AnalysisResult;
  verification?: Verification;
}

export interface Rating {
  relevance: number;
  specificity: number;
  structure: number;
  usefulness: number;
}

export interface Verdict {
  winner: 'original' | 'improved' | 'tie';
  scores: { original: number; improved: number };
  ratings: { original: Rating; improved: Rating };
  reason: string;
}

export class ApiError extends Error {}

/** Calls the server to rewrite a prompt with Gemini (or the rule-based fallback). */
export async function requestImprovement(prompt: string, language = 'auto', target = 'general', signal?: AbortSignal): Promise<ImproveResponse> {
  let response: Response;
  try {
    response = await fetch('/api/improve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, language, target }),
      signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  const body = (await response.json().catch(() => ({}))) as Partial<ImproveResponse> & { error?: string };
  if (!response.ok) {
    throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  }
  return body as ImproveResponse;
}

export interface CompareResponse {
  original: string;
  improved: string;
}

/** Runs both prompts through Gemini so their answers can be compared side by side. */
export async function requestComparison(original: string, improved: string, language = 'auto', signal?: AbortSignal): Promise<CompareResponse> {
  let response: Response;
  try {
    response = await fetch('/api/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ original, improved, language }),
      signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  const body = (await response.json().catch(() => ({}))) as Partial<CompareResponse> & { error?: string };
  if (!response.ok) {
    throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  }
  return body as CompareResponse;
}

/** Pings the server so a sleeping free-tier instance starts waking up before the user needs it. */
export function wakeServer(): void {
  if (typeof fetch !== 'function') return;
  void fetch('/api/health', { cache: 'no-store' }).catch(() => undefined);
}

/** Reads a Blob as base64 (without the data: prefix). */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error ?? new Error('Could not read audio'));
    reader.readAsDataURL(blob);
  });
}

/** Sends recorded speech to Gemini and returns the transcript in the spoken language. */
export async function requestTranscription(audio: Blob, language = 'auto', signal?: AbortSignal): Promise<string> {
  const base64 = await blobToBase64(audio);
  let response: Response;
  try {
    response = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: base64, mimeType: audio.type || 'audio/webm', language }),
      signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  return body.text ?? '';
}

function isVerdict(value: Partial<Verdict>): value is Verdict {
  return (
    (value.winner === 'original' || value.winner === 'improved' || value.winner === 'tie') &&
    typeof value.scores?.original === 'number' &&
    typeof value.scores?.improved === 'number' &&
    typeof value.ratings?.original === 'object' &&
    typeof value.ratings?.improved === 'object' &&
    typeof value.reason === 'string'
  );
}

/** Asks the blind judge which test-drive answer better serves the user's goal. */
export async function requestJudge(task: string, original: string, improved: string, language = 'auto', signal?: AbortSignal): Promise<Verdict> {
  let response: Response;
  try {
    response = await fetch('/api/judge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, original, improved, language }),
      signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as Partial<Verdict> & { error?: string };
  if (!response.ok) throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  if (!isVerdict(body)) throw new ApiError('The judge returned an unexpected reply.');
  return body;
}
