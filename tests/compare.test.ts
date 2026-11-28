import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import type { GenerateContentClient, Improver } from '../server/gemini';
import { ANSWER_INSTRUCTION, GeminiAnswerRunner, RunnerUnavailableError, type AnswerRunner } from '../server/runner';
import { LruCache, withTimeout } from '../server/utils';

const improver: Improver = { improve: vi.fn() };

function runnerReturning(run: AnswerRunner['run'], available = true): AnswerRunner {
  return { available, run: vi.fn(run) };
}

describe('POST /api/compare', () => {
  it('returns both answers side by side', async () => {
    const runner = runnerReturning(async (prompt) => `answer to: ${prompt}`);
    const app = createApp({ improver, runner });
    const response = await request(app).post('/api/compare').send({ original: 'Explain tides', improved: 'You are a teacher. Explain tides.' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ original: 'answer to: Explain tides', improved: 'answer to: You are a teacher. Explain tides.' });
    expect(runner.run).toHaveBeenCalledTimes(2);
  });

  it('reports the feature in /api/health', async () => {
    const app = createApp({ improver, runner: runnerReturning(async () => 'x') });
    const response = await request(app).get('/api/health');
    expect(response.body.testDrive).toBe(true);
  });

  it('returns 503 when no Gemini key is configured', async () => {
    for (const runner of [undefined, runnerReturning(async () => 'x', false)]) {
      const response = await request(createApp({ improver, runner })).post('/api/compare').send({ original: 'a b', improved: 'c d' });
      expect(response.status).toBe(503);
    }
  });

  it('explains rate limits clearly', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const runner = runnerReturning(async () => {
      throw Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
    });
    const response = await request(createApp({ improver, runner })).post('/api/compare').send({ original: 'a', improved: 'b' });
    expect(response.status).toBe(502);
    expect(response.body.error).toMatch(/rate limit/);
    warn.mockRestore();
  });

  it('returns 502 without internals when Gemini fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const runner = runnerReturning(async () => {
      throw new Error('secret quota detail');
    });
    const response = await request(createApp({ improver, runner })).post('/api/compare').send({ original: 'a', improved: 'b' });
    expect(response.status).toBe(502);
    expect(JSON.stringify(response.body)).not.toContain('secret');
    warn.mockRestore();
  });

  it.each([
    ['missing fields', {}],
    ['an empty improved prompt', { original: 'a', improved: '  ' }],
    ['an oversized original prompt', { original: 'a'.repeat(4001), improved: 'b' }],
    ['an oversized improved prompt', { original: 'a', improved: 'b'.repeat(8001) }],
  ])('rejects %s with 400', async (_label, body) => {
    const response = await request(createApp({ improver, runner: runnerReturning(async () => 'x') }))
      .post('/api/compare')
      .send(body);
    expect(response.status).toBe(400);
  });
});

describe('GeminiAnswerRunner', () => {
  const client = (text?: string): GenerateContentClient & { generateContent: ReturnType<typeof vi.fn> } => ({
    generateContent: vi.fn(async () => ({ text })),
  });

  it('is unavailable and throws without a client', async () => {
    const runner = new GeminiAnswerRunner(null, 'm');
    expect(runner.available).toBe(false);
    await expect(runner.run('hi')).rejects.toBeInstanceOf(RunnerUnavailableError);
  });

  it('sends the prompt as-is with the same concise-answer instruction', async () => {
    const fake = client('An answer');
    const runner = new GeminiAnswerRunner(fake, 'gemini-test');
    expect(await runner.run('Explain tides')).toBe('An answer');
    const call = fake.generateContent.mock.calls[0]?.[0];
    expect(call.model).toBe('gemini-test');
    expect(call.contents).toBe('Explain tides');
    expect(call.config.systemInstruction).toBe(ANSWER_INSTRUCTION);
    expect(call.config.thinkingConfig).toBeUndefined();
  });

  it('caches answers for identical prompts', async () => {
    const fake = client('An answer');
    const runner = new GeminiAnswerRunner(fake, 'm');
    await runner.run('same');
    await runner.run('same');
    expect(fake.generateContent).toHaveBeenCalledTimes(1);
  });

  it('rejects empty answers', async () => {
    await expect(new GeminiAnswerRunner(client('  '), 'm').run('x')).rejects.toThrow('empty answer');
  });

  it('times out slow calls', async () => {
    const slow: GenerateContentClient = { generateContent: () => new Promise(() => undefined) };
    await expect(new GeminiAnswerRunner(slow, 'm', 20).run('x')).rejects.toThrow('timed out');
  });
});

describe('server utils', () => {
  it('LruCache evicts the least recently used entry', () => {
    const cache = new LruCache<number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(2);
  });

  it('LruCache updates an existing key without growing', () => {
    const cache = new LruCache<number>(2);
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });

  it('withTimeout resolves fast promises', async () => {
    await expect(withTimeout(Promise.resolve(7), 50)).resolves.toBe(7);
  });
});
