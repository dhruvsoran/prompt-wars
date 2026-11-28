import type { AnalysisResult } from '../shared/analyzer.js';
import type { Improvement } from '../shared/improver.js';

export interface ImproveResponse extends Improvement {
  analysis: AnalysisResult;
}

export class ApiError extends Error {}

/** Calls the server to rewrite a prompt with Gemini (or the rule-based fallback). */
export async function requestImprovement(prompt: string, signal?: AbortSignal): Promise<ImproveResponse> {
  let response: Response;
  try {
    response = await fetch('/api/improve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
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
export async function requestComparison(original: string, improved: string, signal?: AbortSignal): Promise<CompareResponse> {
  let response: Response;
  try {
    response = await fetch('/api/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ original, improved }),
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
