import { describe, expect, it } from 'vitest';
import { findSignals, MAX_PROMPT_LENGTH, segmentPrompt } from '../shared/analyzer';

describe('findSignals', () => {
  it('returns nothing for an empty prompt', () => {
    expect(findSignals('')).toEqual([]);
  });

  it('tags each building block with its kind', () => {
    const prompt = 'You are a chef. Write a recipe for my family as a numbered list, for example soup.';
    const kinds = findSignals(prompt).map((signal) => signal.kind);
    expect(kinds).toEqual(expect.arrayContaining(['role', 'task', 'context', 'format', 'examples']));
  });

  it('flags vague words', () => {
    const signals = findSignals('Write something nice');
    const vague = signals.filter((signal) => signal.kind === 'vague');
    expect(vague.map((signal) => 'Write something nice'.slice(signal.start, signal.end))).toEqual(['something', 'nice']);
  });

  it('never returns overlapping spans and keeps them in order', () => {
    const signals = findSignals('You are an expert. Write a list of 5 points in JSON format, for example: input: x output: y');
    for (let index = 1; index < signals.length; index += 1) {
      expect(signals[index]!.start).toBeGreaterThanOrEqual(signals[index - 1]!.end);
    }
  });

  it('ignores text beyond the maximum length', () => {
    const prompt = `${'a '.repeat(MAX_PROMPT_LENGTH / 2)}write`;
    expect(findSignals(prompt)).toEqual([]);
  });
});

describe('segmentPrompt', () => {
  it('rebuilds the original text exactly', () => {
    const prompt = 'You are a tutor.\nExplain fractions to students in 3 bullet points.';
    expect(
      segmentPrompt(prompt)
        .map((segment) => segment.text)
        .join(''),
    ).toBe(prompt);
  });

  it('marks highlighted and plain segments', () => {
    const segments = segmentPrompt('Explain gravity please');
    expect(segments[0]).toEqual({ text: 'Explain', kind: 'task' });
    expect(segments[1]).toEqual({ text: ' gravity please', kind: null });
  });

  it('returns a single plain segment when nothing matches', () => {
    expect(segmentPrompt('hello world')).toEqual([{ text: 'hello world', kind: null }]);
  });
});
