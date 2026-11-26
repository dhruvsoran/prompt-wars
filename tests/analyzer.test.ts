import { describe, expect, it } from 'vitest';
import { analyzePrompt, countWords, gradeFor, MAX_PROMPT_LENGTH } from '../shared/analyzer';

const STRONG_PROMPT = `You are an experienced science teacher.
Write a summary of the causes of climate change for my class of 14-year-old students, so that they can prepare for a quiz.
Keep it under 150 words, use a friendly tone and avoid jargon.
Format the answer as a numbered list.
For example: "1. Burning fossil fuels releases carbon dioxide."`;

describe('countWords', () => {
  it('returns 0 for empty or whitespace-only text', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t ')).toBe(0);
  });

  it('counts words separated by any whitespace', () => {
    expect(countWords('one  two\nthree\tfour')).toBe(4);
  });
});

describe('gradeFor', () => {
  it.each([
    [100, 'Excellent'],
    [85, 'Excellent'],
    [84, 'Good'],
    [65, 'Good'],
    [64, 'Fair'],
    [40, 'Fair'],
    [39, 'Weak'],
    [0, 'Weak'],
  ])('maps %i to %s', (score, grade) => {
    expect(gradeFor(score)).toBe(grade);
  });
});

describe('analyzePrompt', () => {
  it('flags an empty prompt as high severity and scores 0', () => {
    const result = analyzePrompt('');
    expect(result.overall).toBe(0);
    expect(result.grade).toBe('Weak');
    expect(result.issues[0]).toMatchObject({ id: 'empty', severity: 'high' });
  });

  it('rates a vague one-liner as weak and explains why', () => {
    const result = analyzePrompt('Write something good');
    expect(result.overall).toBeLessThan(40);
    const ids = result.issues.map((issue) => issue.id);
    expect(ids).toContain('too-short');
    expect(ids).toContain('vague');
    expect(ids).toContain('missing-role');
  });

  it('rates a well-structured prompt as excellent with every dimension present', () => {
    const result = analyzePrompt(STRONG_PROMPT);
    expect(result.grade).toBe('Excellent');
    expect(result.dimensions.every((dimension) => dimension.passed)).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('returns all six dimensions with weights that sum to 1', () => {
    const { dimensions } = analyzePrompt(STRONG_PROMPT);
    expect(dimensions.map((dimension) => dimension.id)).toEqual(['role', 'task', 'context', 'constraints', 'format', 'examples']);
    const totalWeight = dimensions.reduce((sum, dimension) => sum + dimension.weight, 0);
    expect(totalWeight).toBeCloseTo(1, 5);
  });

  it('keeps every score within 0–100', () => {
    for (const prompt of ['', 'hi', STRONG_PROMPT, 'stuff things etc whatever '.repeat(50)]) {
      const result = analyzePrompt(prompt);
      expect(result.overall).toBeGreaterThanOrEqual(0);
      expect(result.overall).toBeLessThanOrEqual(100);
      for (const dimension of result.dimensions) {
        expect(dimension.score).toBeGreaterThanOrEqual(0);
        expect(dimension.score).toBeLessThanOrEqual(100);
      }
    }
  });

  it('penalises vague wording', () => {
    const precise = analyzePrompt('You are a chef. Write a vegetarian dinner recipe for two people in under 200 words.');
    const vague = analyzePrompt('You are a chef. Write a nice recipe with some stuff and things for two people in under 200 words.');
    expect(vague.overall).toBeLessThan(precise.overall);
  });

  it('gives partial task credit to a very short command', () => {
    const task = analyzePrompt('Summarise this').dimensions.find((dimension) => dimension.id === 'task');
    expect(task?.score).toBe(50);
    expect(task?.passed).toBe(false);
  });

  it('ignores text beyond the maximum length', () => {
    const long = 'a '.repeat(MAX_PROMPT_LENGTH);
    expect(analyzePrompt(long).wordCount).toBe(MAX_PROMPT_LENGTH / 2);
  });

  it('is deterministic', () => {
    expect(analyzePrompt(STRONG_PROMPT)).toEqual(analyzePrompt(STRONG_PROMPT));
  });
});
