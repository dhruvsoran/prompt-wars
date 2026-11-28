import { describe, expect, it } from 'vitest';
import { analyzePrompt } from '../shared/analyzer';
import type { ImproveResponse } from '../src/api';
import { buildStages } from '../src/components/Pipeline';

const idle = { phase: 'idle' as const };
const improvement = (verification?: ImproveResponse['verification'], source: 'gemini' | 'rules' = 'gemini'): ImproveResponse => ({
  improvedPrompt: 'x',
  rationale: ['r'],
  source,
  analysis: analyzePrompt('x'),
  verification,
});

describe('buildStages', () => {
  it('starts with every stage waiting', () => {
    const stages = buildStages({ analysis: null, improvement: null, isImproving: false, timings: {}, drive: idle, judge: idle });
    expect(stages.map((stage) => stage.id)).toEqual(['analyse', 'rewrite', 'verify', 'drive', 'judge']);
    expect(stages.every((stage) => stage.phase === 'idle')).toBe(true);
  });

  it('shows the rewrite running and formats timings', () => {
    const stages = buildStages({
      analysis: analyzePrompt('Explain tides'),
      improvement: null,
      isImproving: true,
      timings: { analyse: 0.2 },
      drive: idle,
      judge: idle,
    });
    expect(stages[0]).toMatchObject({ phase: 'done', detail: expect.stringContaining('1 ms') });
    expect(stages[1]).toMatchObject({ phase: 'running' });
  });

  it('flags a replaced rewrite and the built-in coach', () => {
    const stages = buildStages({
      analysis: analyzePrompt('a'),
      improvement: improvement({ before: 70, after: 75, passed: true, replaced: true }, 'rules'),
      isImproving: false,
      timings: { rewrite: 2400 },
      drive: idle,
      judge: idle,
    });
    expect(stages[1]?.detail).toBe('Built-in coach · 2.4 s');
    expect(stages[2]?.detail).toBe('70 → 75 · replaced');
  });

  it('marks a failed verification', () => {
    const stages = buildStages({
      analysis: analyzePrompt('a'),
      improvement: improvement({ before: 70, after: 60, passed: false, replaced: false }),
      isImproving: false,
      timings: {},
      drive: idle,
      judge: idle,
    });
    expect(stages[2]?.phase).toBe('error');
  });

  it('describes test drive and judge outcomes', () => {
    const verdict = { winner: 'tie' as const, scores: { original: 70, improved: 70 }, ratings: {} as never, reason: 'Same.' };
    const done = buildStages({
      analysis: null,
      improvement: null,
      isImproving: false,
      timings: {},
      drive: { phase: 'done', ms: 5100 },
      judge: { phase: 'done', verdict },
    });
    expect(done[3]?.detail).toBe('2 answers · 5.1 s');
    expect(done[4]?.detail).toBe('Tie · 70 vs 70');

    const failed = buildStages({
      analysis: null,
      improvement: null,
      isImproving: false,
      timings: {},
      drive: { phase: 'error' },
      judge: { phase: 'error' },
    });
    expect(failed[3]?.detail).toMatch(/retry/);
    expect(failed[4]?.detail).toBe('Unavailable');

    const originalWins = buildStages({
      analysis: null,
      improvement: null,
      isImproving: false,
      timings: {},
      drive: { phase: 'running' },
      judge: { phase: 'done', verdict: { ...verdict, winner: 'original', scores: { original: 80, improved: 60 } } },
    });
    expect(originalWins[3]?.detail).toBe('Asking Gemini…');
    expect(originalWins[4]?.detail).toBe('Original wins · 60 vs 80');
  });
});
