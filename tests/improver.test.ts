import { describe, expect, it } from 'vitest';
import { analyzePrompt } from '../shared/analyzer';
import { improvePromptWithRules } from '../shared/improver';
import { applyPattern, PROMPT_PATTERNS } from '../shared/patterns';

describe('improvePromptWithRules', () => {
  it('keeps the original task and adds every missing section', () => {
    const result = improvePromptWithRules('Write something about climate change.');
    expect(result.source).toBe('rules');
    expect(result.improvedPrompt).toContain('## Task\nWrite something about climate change.');
    for (const heading of ['## Role', '## Context', '## Constraints', '## Output format', '## Example']) {
      expect(result.improvedPrompt).toContain(heading);
    }
    expect(result.rationale.length).toBeGreaterThan(1);
  });

  it('raises the score of a weak prompt', () => {
    const original = 'Explain photosynthesis.';
    const improved = improvePromptWithRules(original).improvedPrompt;
    expect(analyzePrompt(improved).overall).toBeGreaterThan(analyzePrompt(original).overall);
  });

  it('places the role section before the task', () => {
    const { improvedPrompt } = improvePromptWithRules('Explain recursion.');
    expect(improvedPrompt.indexOf('## Role')).toBeLessThan(improvedPrompt.indexOf('## Task'));
  });

  it('does not add sections that are already present', () => {
    const strong =
      'You are a senior editor. Rewrite this paragraph for a beginner audience. Keep it under 80 words. Format it as a bullet list. For example: "- Short point".';
    const result = improvePromptWithRules(strong);
    expect(result.improvedPrompt).not.toContain('## Role');
    expect(result.rationale[0]).toMatch(/already covers/);
  });
});

describe('prompt patterns', () => {
  it('has unique ids and a {{prompt}} placeholder in every template', () => {
    const ids = PROMPT_PATTERNS.map((pattern) => pattern.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const pattern of PROMPT_PATTERNS) {
      expect(pattern.template).toContain('{{prompt}}');
    }
  });

  it('wraps the user prompt with the chosen pattern', () => {
    const result = applyPattern('chain-of-thought', '  What is 17 x 23?  ');
    expect(result.startsWith('What is 17 x 23?')).toBe(true);
    expect(result).toContain('step by step');
  });

  it('uses a placeholder when the prompt is empty', () => {
    expect(applyPattern('persona', '')).toContain('[your prompt]');
  });

  it('throws for an unknown pattern', () => {
    expect(() => applyPattern('does-not-exist', 'x')).toThrow('Unknown pattern');
  });
});
