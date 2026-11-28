import { describe, expect, it, vi } from 'vitest';
import { GeminiImprover, type GenerateContentClient } from '../server/gemini';
import { DEFAULT_MODELS, describeGeminiError, isModelUnavailable, ModelRouter, modelsFromEnv } from '../server/models';

const notFound = () => Object.assign(new Error('models/x is not found for API version v1beta'), { status: 404 });

describe('modelsFromEnv', () => {
  it('uses current Flash models by default', () => {
    expect(modelsFromEnv({})).toEqual([...DEFAULT_MODELS]);
    expect(DEFAULT_MODELS[0]).toBe('gemini-3.5-flash');
  });

  it('tries GEMINI_MODEL first without duplicating it', () => {
    const models = modelsFromEnv({ GEMINI_MODEL: 'gemini-2.5-flash' });
    expect(models[0]).toBe('gemini-2.5-flash');
    expect(models.filter((model) => model === 'gemini-2.5-flash')).toHaveLength(1);
  });
});

describe('isModelUnavailable', () => {
  it.each([
    [notFound(), true],
    [new Error('This model is no longer available'), true],
    [Object.assign(new Error('quota'), { status: 429 }), false],
    ['plain string', false],
  ])('classifies %s', (error, expected) => {
    expect(isModelUnavailable(error)).toBe(expected);
  });
});

describe('describeGeminiError', () => {
  it.each([
    [Object.assign(new Error('x'), { status: 429 }), /rate limit/],
    [new Error('RESOURCE_EXHAUSTED: quota exceeded'), /rate limit/],
    [Object.assign(new Error('x'), { status: 403 }), /API key was rejected/],
    [new Error('API key not valid'), /API key was rejected/],
    [new Error('Gemini request timed out'), /too long/],
    [notFound(), /No Gemini model/],
    [new Error('boom'), /could not answer/],
  ])('explains %s', (error, pattern) => {
    expect(describeGeminiError(error)).toMatch(pattern);
  });
});

describe('ModelRouter', () => {
  it('skips models that are not found and remembers the one that works', async () => {
    const generateContent = vi.fn(async ({ model }: { model: string }) => {
      if (model === 'old') throw notFound();
      return { text: `from ${model}` };
    });
    const router = new ModelRouter({ generateContent } as unknown as GenerateContentClient, ['old', 'new']);
    expect(await router.generate({ contents: 'hi', config: { temperature: 0 } })).toEqual({ text: 'from new' });
    expect(router.model).toBe('new');
    await router.generate({ contents: 'again', config: { temperature: 0 } });
    expect(generateContent).toHaveBeenCalledTimes(3);
    expect(generateContent.mock.calls[2]?.[0].model).toBe('new');
  });

  it('does not switch models for other errors', async () => {
    const generateContent = vi.fn(async () => {
      throw Object.assign(new Error('quota'), { status: 429 });
    });
    const router = new ModelRouter({ generateContent } as unknown as GenerateContentClient, ['a', 'b']);
    await expect(router.generate({ contents: 'x', config: { temperature: 0 } })).rejects.toThrow('quota');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('throws the last error when every model is unavailable', async () => {
    const generateContent = vi.fn(async () => {
      throw notFound();
    });
    const router = new ModelRouter({ generateContent } as unknown as GenerateContentClient, ['a', 'b']);
    await expect(router.generate({ contents: 'x', config: { temperature: 0 } })).rejects.toThrow('not found');
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('requires at least one model', () => {
    expect(() => new ModelRouter({ generateContent: vi.fn() }, [])).toThrow();
  });
});

describe('GeminiImprover fallback notices', () => {
  it('explains why it fell back and does not cache the fallback', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('quota'), { status: 429 }))
      .mockResolvedValueOnce({ text: JSON.stringify({ improvedPrompt: 'Better', rationale: ['Why'] }) });
    const improver = new GeminiImprover({ generateContent }, ['m'], 1000, { warn: vi.fn() });

    const first = await improver.improve('Explain X');
    expect(first.source).toBe('rules');
    expect(first.notice).toMatch(/rate limit/);

    const second = await improver.improve('Explain X');
    expect(second.source).toBe('gemini');
    expect(second.notice).toBeUndefined();
  });
});
