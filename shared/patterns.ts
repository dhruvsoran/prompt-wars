/** Library of proven prompt-engineering patterns the user can apply in one click. */

export interface PromptPattern {
  id: string;
  name: string;
  description: string;
  /** `{{prompt}}` is replaced with the user's prompt. */
  template: string;
}

export const PROMPT_PATTERNS: readonly PromptPattern[] = [
  {
    id: 'persona',
    name: 'Persona',
    description: 'Give the model an expert identity to raise answer quality.',
    template: 'You are a world-class expert on this topic.\n\n{{prompt}}',
  },
  {
    id: 'chain-of-thought',
    name: 'Step-by-step reasoning',
    description: 'Ask the model to reason before answering. Best for logic and maths.',
    template: '{{prompt}}\n\nThink through the problem step by step, then give the final answer on its own line starting with "Answer:".',
  },
  {
    id: 'few-shot',
    name: 'Few-shot examples',
    description: 'Show input → output pairs so the model copies the pattern.',
    template: '{{prompt}}\n\nFollow these examples:\nInput: [example 1]\nOutput: [result 1]\n\nInput: [example 2]\nOutput: [result 2]',
  },
  {
    id: 'structured-output',
    name: 'Structured JSON output',
    description: 'Get machine-readable answers you can use in code.',
    template: '{{prompt}}\n\nReturn only valid JSON that matches this shape:\n{ "summary": string, "points": string[] }',
  },
  {
    id: 'clarify-first',
    name: 'Ask clarifying questions',
    description: 'Let the model ask what it needs before it answers.',
    template: '{{prompt}}\n\nBefore you answer, ask me up to 3 clarifying questions if anything important is unclear.',
  },
  {
    id: 'self-critique',
    name: 'Self-critique',
    description: 'Have the model review and improve its own draft.',
    template: '{{prompt}}\n\nWrite a first draft, list its 3 biggest weaknesses, then give an improved final version.',
  },
];

export function applyPattern(patternId: string, prompt: string): string {
  const pattern = PROMPT_PATTERNS.find((candidate) => candidate.id === patternId);
  if (!pattern) throw new Error(`Unknown pattern: ${patternId}`);
  return pattern.template.replace('{{prompt}}', prompt.trim() || '[your prompt]');
}
