import { describe, expect, it, vi } from 'vitest';
import { createImproverFromEnv, GeminiImprover, SYSTEM_INSTRUCTION, type GenerateContentClient } from '../server/gemini';

const silentLogger = { warn: vi.fn() };

function fakeClient(text: string | (() => Promise<{ text?: string }>)): GenerateContentClient & { generateContent: ReturnType<typeof vi.fn> } {
  return {
    generateContent: vi.fn(typeof text === 'string' ? async () => ({ text }) : text),
  };
}

const VALID_JSON = JSON.stringify({ improvedPrompt: 'You are a teacher. Explain X.', rationale: ['Added a role.'] });

describe('GeminiImprover', () => {
  it('returns the Gemini rewrite when the response is valid JSON', async () => {
    const client = fakeClient(VALID_JSON);
    const improver = new GeminiImprover(client, 'gemini-test', 1000, silentLogger);
    const result = await improver.improve('Explain X');
    expect(result).toEqual({ improvedPrompt: 'You are a teacher. Explain X.', rationale: ['Added a role.'], source: 'gemini' });
  });

  it('sends the system instruction, JSON mime type and the prompt as delimited data', async () => {
    const client = fakeClient(VALID_JSON);
    await new GeminiImprover(client, 'gemini-test', 1000, silentLogger).improve('Explain X');
    const request = client.generateContent.mock.calls[0]?.[0];
    expect(request.model).toBe('gemini-test');
    expect(request.contents).toContain('"""\nExplain X\n"""');
    expect(request.config.systemInstruction).toContain(SYSTEM_INSTRUCTION);
    expect(request.config.systemInstruction).toContain('same language as the user prompt');
    expect(request.config.responseMimeType).toBe('application/json');
  });

  it('uses the rule-based fallback when no client is configured', async () => {
    const result = await new GeminiImprover(null).improve('Explain X');
    expect(result.source).toBe('rules');
  });

  it('falls back when Gemini returns malformed JSON', async () => {
    const result = await new GeminiImprover(fakeClient('not json'), 'm', 1000, silentLogger).improve('Explain X');
    expect(result.source).toBe('rules');
    expect(silentLogger.warn).toHaveBeenCalled();
  });

  it('falls back when Gemini returns JSON in the wrong shape', async () => {
    const result = await new GeminiImprover(fakeClient('{"foo":1}'), 'm', 1000, silentLogger).improve('Explain X');
    expect(result.source).toBe('rules');
  });

  it('falls back when the Gemini call throws', async () => {
    const client = fakeClient(async () => {
      throw new Error('quota exceeded');
    });
    const result = await new GeminiImprover(client, 'm', 1000, silentLogger).improve('Explain X');
    expect(result.source).toBe('rules');
  });

  it('falls back when Gemini times out', async () => {
    const client = fakeClient(() => new Promise(() => undefined));
    const result = await new GeminiImprover(client, 'm', 20, silentLogger).improve('Explain X');
    expect(result.source).toBe('rules');
  });

  it('caches results so identical prompts call Gemini once', async () => {
    const client = fakeClient(VALID_JSON);
    const improver = new GeminiImprover(client, 'm', 1000, silentLogger);
    await improver.improve('Explain X');
    await improver.improve('Explain X');
    expect(client.generateContent).toHaveBeenCalledTimes(1);
  });

  it('evicts the oldest entry once the cache is full', async () => {
    const client = fakeClient(VALID_JSON);
    const improver = new GeminiImprover(client, 'm', 1000, silentLogger);
    for (let index = 0; index <= 100; index += 1) await improver.improve(`prompt ${index}`);
    await improver.improve('prompt 0');
    expect(client.generateContent).toHaveBeenCalledTimes(102);
  });
});

describe('createImproverFromEnv', () => {
  it('works without an API key (fallback mode)', async () => {
    const improver = createImproverFromEnv({});
    expect((await improver.improve('Explain X')).source).toBe('rules');
  });

  it('creates a Gemini client when a key is set', () => {
    expect(createImproverFromEnv({ GEMINI_API_KEY: 'test-key' })).toBeInstanceOf(GeminiImprover);
  });
});
