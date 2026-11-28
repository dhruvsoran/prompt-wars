import type { AnalysisResult } from '../shared/analyzer.js';
import type { Improvement } from '../shared/improver.js';

export interface ImproveResponse extends Improvement {
  analysis: AnalysisResult;
}

export class ApiError extends Error {}

/** Calls the server to rewrite a prompt with Gemini (or the rule-based fallback). */
export async function requestImprovement(prompt: string, language = 'auto', signal?: AbortSignal): Promise<ImproveResponse> {
  let response: Response;
  try {
    response = await fetch('/api/improve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, language }),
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
export async function requestTranscription(audio: Blob, signal?: AbortSignal): Promise<string> {
  const base64 = await blobToBase64(audio);
  let response: Response;
  try {
    response = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: base64, mimeType: audio.type || 'audio/webm' }),
      signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) throw new ApiError(body.error ?? `Request failed (${response.status}).`);
  return body.text ?? '';
}
