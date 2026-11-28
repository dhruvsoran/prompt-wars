/**
 * PromptForge core engine, exposed through Graftcode Gateway.
 *
 * Graftcode hosts this module and makes every public static method below
 * callable from other apps as if it were a local function (no REST routes,
 * DTOs or client code). It reuses the exact same shared logic as the web app
 * and needs no API key of its own; the Graftcode Project Key is supplied to the
 * Gateway at runtime through the GRAFTCODE_PROJECT_KEY environment variable.
 */
import { analyzePrompt, findSignals, MAX_PROMPT_LENGTH, type AnalysisResult, type Signal } from '../../shared/analyzer.js';
import { improvePromptWithRules, type Improvement } from '../../shared/improver.js';
import { applyPattern, PROMPT_PATTERNS, type PromptPattern } from '../../shared/patterns.js';
import { verifyImprovement, type Verification } from '../../shared/verify.js';

function requirePrompt(value: unknown, name = 'prompt'): string {
  if (typeof value !== 'string') throw new TypeError(`${name} must be a string`);
  const trimmed = value.trim();
  if (!trimmed) throw new RangeError(`${name} must not be empty`);
  if (trimmed.length > MAX_PROMPT_LENGTH) throw new RangeError(`${name} must be at most ${MAX_PROMPT_LENGTH} characters`);
  return trimmed;
}

export class PromptForgeService {
  /** Scores a prompt (0–100) on six building blocks and lists what to improve. */
  static analyze(prompt: string): AnalysisResult {
    return analyzePrompt(requirePrompt(prompt));
  }

  /** The exact words that triggered each building block, for highlighting. */
  static xray(prompt: string): Signal[] {
    return findSignals(requirePrompt(prompt));
  }

  /** Instant, deterministic rewrite that adds the missing building blocks. */
  static improve(prompt: string): Improvement {
    return improvePromptWithRules(requirePrompt(prompt));
  }

  /** The quality gate: is the rewrite at least as strong as the original? */
  static verify(originalPrompt: string, improvedPrompt: string): Verification {
    const original = requirePrompt(originalPrompt, 'originalPrompt');
    const improved = requirePrompt(improvedPrompt, 'improvedPrompt');
    return verifyImprovement(original, { improvedPrompt: improved, rationale: ['Supplied by caller'], source: 'gemini' }).verification;
  }

  /** The prompt-engineering techniques PromptForge can apply. */
  static listTechniques(): PromptPattern[] {
    return PROMPT_PATTERNS.map((pattern) => ({ ...pattern }));
  }

  /** Wraps a prompt in a technique such as "chain-of-thought" or "few-shot". */
  static applyTechnique(techniqueId: string, prompt: string): string {
    if (typeof techniqueId !== 'string') throw new TypeError('techniqueId must be a string');
    return applyPattern(techniqueId, requirePrompt(prompt));
  }
}
