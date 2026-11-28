/**
 * Prompt analyser.
 *
 * Pure, dependency-free heuristics that score a prompt against the six
 * building blocks of an effective LLM prompt. Because it is deterministic
 * it runs instantly in the browser and is fully unit-testable.
 */

export type DimensionId = 'role' | 'task' | 'context' | 'constraints' | 'format' | 'examples';

export interface DimensionResult {
  id: DimensionId;
  label: string;
  /** 0–100 */
  score: number;
  /** Weight of this dimension in the overall score (weights sum to 1). */
  weight: number;
  passed: boolean;
  tip: string;
}

export type Severity = 'high' | 'medium' | 'low';

export interface Issue {
  id: string;
  severity: Severity;
  message: string;
}

export type Grade = 'Excellent' | 'Good' | 'Fair' | 'Weak';

export interface AnalysisResult {
  overall: number;
  grade: Grade;
  wordCount: number;
  dimensions: DimensionResult[];
  issues: Issue[];
}

export const MAX_PROMPT_LENGTH = 4000;

interface DimensionRule {
  id: DimensionId;
  label: string;
  weight: number;
  tip: string;
  patterns: RegExp[];
}

const DIMENSION_RULES: readonly DimensionRule[] = [
  {
    id: 'role',
    label: 'Role / persona',
    weight: 0.15,
    tip: 'Tell the model who to be, e.g. "You are a senior data analyst".',
    patterns: [/\byou are (an?|the)\b/i, /\bact as\b/i, /\bas an? (expert|senior|professional|experienced)\b/i, /\brole\s*:/i, /\bpretend to be\b/i],
  },
  {
    id: 'task',
    label: 'Clear task',
    weight: 0.25,
    tip: 'Start with one specific action verb: write, summarise, compare, classify…',
    patterns: [
      /\b(write|create|generate|draft|summari[sz]e|explain|list|compare|analy[sz]e|classify|translate|rewrite|review|design|plan|extract|outline|evaluate|debug|fix|build|convert|recommend)\b/i,
    ],
  },
  {
    id: 'context',
    label: 'Context & audience',
    weight: 0.2,
    tip: 'Add background: who is it for, why it matters, what is already known.',
    patterns: [
      /\b(context|background|audience|reader|for (a|an|my|our)|because|so that|the goal|purpose|i am|we are|my team|beginner|students?|customers?)\b/i,
    ],
  },
  {
    id: 'constraints',
    label: 'Constraints',
    weight: 0.15,
    tip: 'Set limits: length, tone, what to avoid, what must be included.',
    patterns: [
      /\b\d+\s*(words?|sentences?|paragraphs?|bullets?|points?|lines?|characters?|items?|steps?)\b/i,
      /\b(must|should|avoid|do not|don't|only|at most|at least|no more than|under|limit|tone|formal|casual|concise)\b/i,
    ],
  },
  {
    id: 'format',
    label: 'Output format',
    weight: 0.15,
    tip: 'Say exactly how the answer should look: JSON, table, bullet list, headings…',
    patterns: [/\b(json|table|bullet|numbered|list|markdown|csv|yaml|headings?|format|template|schema|step[- ]by[- ]step|code block)\b/i],
  },
  {
    id: 'examples',
    label: 'Examples',
    weight: 0.1,
    tip: 'Show one input → output example so the model can copy the pattern.',
    patterns: [/\b(example|e\.g\.|for instance|such as|sample)\b/i, /\binput\s*:/i, /\boutput\s*:/i, /```/],
  },
];

const VAGUE_WORDS = /\b(something|stuff|things?|good|nice|etc|whatever|some kind of|kind of|sort of)\b/gi;

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

function scoreDimension(rule: DimensionRule, prompt: string, wordCount: number): number {
  const hits = rule.patterns.filter((pattern) => pattern.test(prompt)).length;
  if (hits === 0) return 0;
  // A task named in a one-liner is still under-specified.
  if (rule.id === 'task' && wordCount < 6) return 50;
  // Present = 90; reinforced by more than one signal = 100.
  return hits >= 2 ? 100 : 90;
}

export function gradeFor(score: number): Grade {
  if (score >= 85) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Weak';
}

/** Analyse a prompt and return a score breakdown with actionable issues. */
export function analyzePrompt(rawPrompt: string): AnalysisResult {
  const prompt = rawPrompt.slice(0, MAX_PROMPT_LENGTH);
  const wordCount = countWords(prompt);

  const dimensions: DimensionResult[] = DIMENSION_RULES.map((rule) => {
    const score = scoreDimension(rule, prompt, wordCount);
    return { id: rule.id, label: rule.label, weight: rule.weight, score, passed: score >= 60, tip: rule.tip };
  });

  const issues: Issue[] = [];

  if (wordCount === 0) {
    issues.push({ id: 'empty', severity: 'high', message: 'The prompt is empty.' });
  } else if (wordCount < 8) {
    issues.push({ id: 'too-short', severity: 'high', message: 'The prompt is very short, so the model has to guess most details.' });
  }

  const vagueMatches = prompt.match(VAGUE_WORDS) ?? [];
  if (vagueMatches.length > 0) {
    const unique = [...new Set(vagueMatches.map((word) => word.toLowerCase()))];
    issues.push({ id: 'vague', severity: 'medium', message: `Replace vague words (${unique.join(', ')}) with specifics.` });
  }

  for (const dimension of dimensions) {
    if (!dimension.passed) {
      const severity: Severity = dimension.weight >= 0.2 ? 'high' : dimension.weight >= 0.15 ? 'medium' : 'low';
      issues.push({ id: `missing-${dimension.id}`, severity, message: `${dimension.label}: ${dimension.tip}` });
    }
  }

  const weighted = dimensions.reduce((sum, dimension) => sum + dimension.score * dimension.weight, 0);
  const vaguePenalty = Math.min(15, vagueMatches.length * 5);
  const overall = Math.max(0, Math.min(100, Math.round(weighted - vaguePenalty)));

  return { overall, grade: gradeFor(overall), wordCount, dimensions, issues };
}

export type SignalKind = DimensionId | 'vague';

/** A span of the prompt that triggered a building block (or a vague word). */
export interface Signal {
  start: number;
  end: number;
  kind: SignalKind;
}

/** A piece of the prompt, optionally tagged with the signal it carries. */
export interface Segment {
  text: string;
  kind: SignalKind | null;
}

const SIGNAL_PATTERNS: readonly { kind: SignalKind; pattern: RegExp }[] = [
  { kind: 'vague', pattern: VAGUE_WORDS },
  ...DIMENSION_RULES.flatMap((rule) => rule.patterns.map((pattern) => ({ kind: rule.id as SignalKind, pattern }))),
];

/**
 * Finds every word or phrase that the analyser reacts to, without overlaps.
 * Earlier and longer matches win, so the result reads left to right.
 */
export function findSignals(rawPrompt: string): Signal[] {
  const prompt = rawPrompt.slice(0, MAX_PROMPT_LENGTH);
  const candidates: Signal[] = [];

  for (const { kind, pattern } of SIGNAL_PATTERNS) {
    const global = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
    for (const match of prompt.matchAll(global)) {
      if (match[0].length > 0 && match.index !== undefined) {
        candidates.push({ start: match.index, end: match.index + match[0].length, kind });
      }
    }
  }

  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const signals: Signal[] = [];
  let cursor = 0;
  for (const candidate of candidates) {
    if (candidate.start >= cursor) {
      signals.push(candidate);
      cursor = candidate.end;
    }
  }
  return signals;
}

/** Splits the prompt into plain and highlighted segments for the X-ray view. */
export function segmentPrompt(rawPrompt: string): Segment[] {
  const prompt = rawPrompt.slice(0, MAX_PROMPT_LENGTH);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const signal of findSignals(prompt)) {
    if (signal.start > cursor) segments.push({ text: prompt.slice(cursor, signal.start), kind: null });
    segments.push({ text: prompt.slice(signal.start, signal.end), kind: signal.kind });
    cursor = signal.end;
  }
  if (cursor < prompt.length) segments.push({ text: prompt.slice(cursor), kind: null });
  return segments;
}
