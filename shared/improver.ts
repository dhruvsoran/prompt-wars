/**
 * Deterministic prompt improver.
 *
 * Used when Gemini is unavailable (no API key, network error, timeout) so the
 * app always returns a useful, structured rewrite. It keeps the user's own
 * words and only adds the sections the analyser found missing.
 */
import { analyzePrompt, type DimensionId } from './analyzer.js';

export interface Improvement {
  improvedPrompt: string;
  rationale: string[];
  source: 'gemini' | 'rules';
  /** Why Gemini was not used, when it was configured but failed. */
  notice?: string;
  /** English rendering of a non-English improved prompt, used only for scoring. */
  englishVersion?: string;
}

const SECTION_TEMPLATES: Record<Exclude<DimensionId, 'task'>, { heading: string; body: string; why: string }> = {
  role: {
    heading: 'Role',
    body: 'You are an experienced expert in this subject who explains things clearly and accurately.',
    why: 'Added a role so the model answers with the right expertise and voice.',
  },
  context: {
    heading: 'Context',
    body: '- Audience: [who will read this]\n- Goal: [what this output will be used for]',
    why: 'Added a context block, because the model cannot infer your audience or goal.',
  },
  constraints: {
    heading: 'Constraints',
    body: '- Keep it under [N] words.\n- Use a [formal / friendly] tone.\n- If information is missing, say so instead of guessing.',
    why: 'Added constraints on length, tone and honesty to keep the answer focused.',
  },
  format: {
    heading: 'Output format',
    body: 'Respond in Markdown with a short heading, then bullet points.',
    why: 'Specified the output format so the answer is easy to scan and reuse.',
  },
  examples: {
    heading: 'Example',
    body: 'Input: [a short sample input]\nOutput: [the kind of answer you expect]',
    why: 'Added an example slot; one example is often the biggest quality boost.',
  },
};

const SECTION_ORDER: Exclude<DimensionId, 'task'>[] = ['role', 'context', 'constraints', 'format', 'examples'];

export function improvePromptWithRules(rawPrompt: string): Improvement {
  const prompt = rawPrompt.trim();
  const analysis = analyzePrompt(prompt);
  const missing = new Set(analysis.dimensions.filter((dimension) => !dimension.passed).map((dimension) => dimension.id));

  const sections: string[] = [];
  const rationale: string[] = [];

  if (missing.has('role')) {
    sections.push(`## ${SECTION_TEMPLATES.role.heading}\n${SECTION_TEMPLATES.role.body}`);
    rationale.push(SECTION_TEMPLATES.role.why);
  }

  sections.push(`## Task\n${prompt}`);
  if (missing.has('task')) {
    rationale.push('Kept your task but it needs a clearer action verb (write, compare, summarise…).');
  }

  for (const id of SECTION_ORDER.slice(1)) {
    if (missing.has(id)) {
      sections.push(`## ${SECTION_TEMPLATES[id].heading}\n${SECTION_TEMPLATES[id].body}`);
      rationale.push(SECTION_TEMPLATES[id].why);
    }
  }

  if (rationale.length === 0) {
    rationale.push('Your prompt already covers every building block. Only the structure was tidied.');
  }
  rationale.push('Replace anything in [square brackets] with your own details.');

  return { improvedPrompt: sections.join('\n\n'), rationale, source: 'rules' };
}
