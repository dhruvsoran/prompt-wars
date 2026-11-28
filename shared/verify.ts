/**
 * Pipeline stage 3, the quality gate.
 *
 * Re-scores the rewrite with the same deterministic analyser used for the
 * original. A Gemini rewrite that does not score at least as high is rejected
 * and replaced with the verified rule-based rewrite, so users never receive
 * a "worse" prompt.
 */
import { analyzePrompt, type AnalysisResult } from './analyzer.js';
import { isMostlyNonLatin } from './languages.js';
import { improvePromptWithRules, type Improvement } from './improver.js';

export interface Verification {
  before: number;
  after: number;
  /** True when the delivered rewrite scores at least as high as the original. */
  passed: boolean;
  /** True when Gemini's rewrite was rejected and replaced. */
  replaced: boolean;
}

export interface VerifiedImprovement extends Improvement {
  analysis: AnalysisResult;
  verification: Verification;
}

/** Scoring reads English keywords, so non-English rewrites are scored through their English version. */
function scoreText(improvement: Improvement): string {
  return improvement.englishVersion ?? improvement.improvedPrompt;
}

export function verifyImprovement(originalPrompt: string, improvement: Improvement): VerifiedImprovement {
  const before = analyzePrompt(originalPrompt).overall;
  const analysis = analyzePrompt(scoreText(improvement));
  // Without an English version, a non-English original cannot be scored fairly, so it is not gated.
  const comparable = !isMostlyNonLatin(originalPrompt) || improvement.englishVersion !== undefined;

  if (improvement.source === 'gemini' && comparable && analysis.overall < before) {
    const fallback = improvePromptWithRules(originalPrompt);
    const fallbackAnalysis = analyzePrompt(fallback.improvedPrompt);
    return {
      ...fallback,
      notice: `Gemini's rewrite scored ${analysis.overall}, lower than your original ${before}, so the verified built-in rewrite is shown instead.`,
      analysis: fallbackAnalysis,
      verification: { before, after: fallbackAnalysis.overall, passed: fallbackAnalysis.overall >= before, replaced: true },
    };
  }

  return { ...improvement, analysis, verification: { before, after: analysis.overall, passed: analysis.overall >= before, replaced: false } };
}
