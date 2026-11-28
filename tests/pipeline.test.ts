import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import type { GenerateContentClient } from '../server/gemini';
import { GeminiJudge, JUDGE_INSTRUCTION, relabelReason, type Judge } from '../server/judge';
import { analyzePrompt } from '../shared/analyzer';
import { verifyImprovement } from '../shared/verify';

type GeminiRequest = Parameters<GenerateContentClient['generateContent']>[0];

const rating = (n: number) => ({ relevance: n, specificity: n, structure: n, usefulness: n });

describe('verifyImprovement (stage 3: quality gate)', () => {
  it('passes a rewrite that scores higher', () => {
    const result = verifyImprovement('Explain tides', {
      improvedPrompt: 'You are an oceanographer. Explain tides to students in 3 bullet points, for example the Moon.',
      rationale: ['r'],
      source: 'gemini',
    });
    expect(result.verification.passed).toBe(true);
    expect(result.verification.replaced).toBe(false);
    expect(result.verification.after).toBeGreaterThan(result.verification.before);
    expect(result.source).toBe('gemini');
  });

  it('rejects a Gemini rewrite that scores lower and serves the verified rewrite', () => {
    const original = 'You are a teacher. Explain tides to students in 3 bullet points, for example the Moon.';
    const result = verifyImprovement(original, { improvedPrompt: 'tides pls', rationale: ['r'], source: 'gemini' });
    expect(result.verification.replaced).toBe(true);
    expect(result.source).toBe('rules');
    expect(result.notice).toMatch(/lower than your original/);
    expect(result.verification.after).toBeGreaterThanOrEqual(analyzePrompt(original).overall);
  });

  it('scores non-English rewrites through their English version', () => {
    const result = verifyImprovement('कहानी लिखो', {
      improvedPrompt: 'आप एक लेखक हैं।',
      englishVersion: 'You are a writer. Write a story for children in 5 bullet points, for example about a tiger.',
      rationale: ['r'],
      source: 'gemini',
    });
    expect(result.analysis.overall).toBeGreaterThan(60);
    expect(result.verification.replaced).toBe(false);
  });

  it('does not gate non-English prompts that cannot be compared', () => {
    const result = verifyImprovement('कहानी लिखो', { improvedPrompt: 'कहानी', rationale: ['r'], source: 'gemini' });
    expect(result.verification.replaced).toBe(false);
  });
});

describe('GeminiJudge (stage 5: blind judge)', () => {
  const reply = (winner: 0 | 1 | 2, a1: number, a2: number) =>
    vi.fn(async (_request: GeminiRequest) => ({
      text: JSON.stringify({ answer1: rating(a1), answer2: rating(a2), winner, reason: 'Answer is clearer.' }),
    }));

  it('maps answers back when the improved answer is shown first', async () => {
    const generateContent = reply(1, 9, 4);
    const verdict = await new GeminiJudge({ generateContent }, ['m'], () => 0.1).judge('goal', 'orig answer', 'better answer');
    expect(verdict.winner).toBe('improved');
    expect(verdict.scores).toEqual({ improved: 90, original: 40 });
    const contents = generateContent.mock.calls[0]?.[0].contents as string;
    expect(contents.indexOf('better answer')).toBeLessThan(contents.indexOf('orig answer'));
  });

  it('maps answers back when the original answer is shown first', async () => {
    const generateContent = reply(2, 3, 8);
    const verdict = await new GeminiJudge({ generateContent }, ['m'], () => 0.9).judge('goal', 'orig answer', 'better answer');
    expect(verdict.winner).toBe('improved');
    expect(verdict.scores).toEqual({ improved: 80, original: 30 });
  });

  it('reports an original win and ties correctly', async () => {
    expect((await new GeminiJudge({ generateContent: reply(1, 8, 5) }, ['m'], () => 0.9).judge('g', 'a', 'b')).winner).toBe('original');
    expect((await new GeminiJudge({ generateContent: reply(0, 6, 6) }, ['m'], () => 0.9).judge('g', 'a', 'b')).winner).toBe('tie');
  });

  it('uses the judge instruction, JSON mode and the chosen language', async () => {
    const generateContent = reply(1, 9, 4);
    await new GeminiJudge({ generateContent }, ['m'], () => 0.1).judge('goal', 'a', 'b', 'ta');
    const config = generateContent.mock.calls[0]?.[0].config;
    expect(config?.systemInstruction).toContain(JUDGE_INSTRUCTION);
    expect(config?.systemInstruction).toContain('Tamil');
    expect(config?.responseMimeType).toBe('application/json');
  });

  it('rejects malformed replies and needs a client', async () => {
    const bad = vi.fn(async () => ({ text: '{"winner": 5}' }));
    await expect(new GeminiJudge({ generateContent: bad }, ['m']).judge('g', 'a', 'b')).rejects.toThrow();
    const off = new GeminiJudge(null, ['m']);
    expect(off.available).toBe(false);
    await expect(off.judge('g', 'a', 'b')).rejects.toThrow('GEMINI_API_KEY');
  });
});

describe('relabelReason', () => {
  it('replaces the shuffled labels with what the user knows', () => {
    expect(relabelReason('Answer 1 includes a clear example, unlike Answer 2.', false)).toBe(
      'The original answer includes a clear example, unlike the improved answer.',
    );
    expect(relabelReason('Answer 1 includes a clear example, unlike Answer 2.', true)).toBe(
      'The improved answer includes a clear example, unlike the original answer.',
    );
    expect(relabelReason('The first answer is vague. The second answer is specific.', true)).toBe(
      'The improved answer is vague. The original answer is specific.',
    );
  });

  it('leaves other text alone', () => {
    expect(relabelReason('Both are equally clear.', true)).toBe('Both are equally clear.');
  });
});

describe('pipeline endpoints', () => {
  const improver = { improve: vi.fn() };

  it('POST /api/improve returns the verification result', async () => {
    const app = createApp({
      improver: {
        improve: vi.fn(async () => ({
          improvedPrompt: 'You are a coach. Write a plan for beginners as a list.',
          rationale: ['r'],
          source: 'gemini' as const,
        })),
      },
    });
    const response = await request(app).post('/api/improve').send({ prompt: 'make plan' });
    expect(response.status).toBe(200);
    expect(response.body.verification).toMatchObject({ passed: true, replaced: false });
  });

  it('POST /api/judge returns the verdict', async () => {
    const verdict = { winner: 'improved', scores: { original: 40, improved: 85 }, ratings: {}, reason: 'Clearer.' };
    const judge: Judge = { available: true, judge: vi.fn(async () => verdict as never) };
    const response = await request(createApp({ improver, judge }))
      .post('/api/judge')
      .send({ task: 'goal', original: 'a', improved: 'b', language: 'hi' });
    expect(response.status).toBe(200);
    expect(response.body.winner).toBe('improved');
    expect(judge.judge).toHaveBeenCalledWith('goal', 'a', 'b', 'hi');
  });

  it('POST /api/judge accepts long Indian-language answers', async () => {
    const judge: Judge = { available: true, judge: vi.fn(async () => ({ winner: 'tie' }) as never) };
    const long = 'उत्तर '.repeat(1500);
    const response = await request(createApp({ improver, judge })).post('/api/judge').send({ task: 'goal', original: long, improved: long });
    expect(response.status).toBe(200);
  });

  it('POST /api/judge validates input and handles missing or failing judges', async () => {
    expect((await request(createApp({ improver })).post('/api/judge').send({ task: 'g', original: 'a', improved: 'b' })).status).toBe(503);
    const judge: Judge = { available: true, judge: vi.fn() };
    expect((await request(createApp({ improver, judge })).post('/api/judge').send({ task: 'g' })).status).toBe(400);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failing: Judge = {
      available: true,
      judge: vi.fn(async () => {
        throw new Error('secret');
      }),
    };
    const failed = await request(createApp({ improver, judge: failing }))
      .post('/api/judge')
      .send({ task: 'g', original: 'a', improved: 'b' });
    expect(failed.status).toBe(502);
    expect(JSON.stringify(failed.body)).not.toContain('secret');
    warn.mockRestore();
  });
});
