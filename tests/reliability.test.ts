import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import { GeminiImprover, readApiKey, type GenerateContentClient } from '../server/gemini';
import { parseModelJson } from '../server/json';
import { GeminiProbe } from '../server/probe';
import { GeminiTranscriber, TRANSCRIBE_INSTRUCTION, transcribeInstruction } from '../server/transcriber';
import { findLanguage, LANGUAGES } from '../shared/languages';

type GeminiRequest = Parameters<GenerateContentClient['generateContent']>[0];

describe('parseModelJson', () => {
  it('parses plain JSON', () => {
    expect(parseModelJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('strips markdown fences and surrounding text', () => {
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson('Here you go: {"a": {"b": 2}} Hope that helps!')).toEqual({ a: { b: 2 } });
  });

  it('throws when there is no JSON', () => {
    expect(() => parseModelJson('no json here')).toThrow('did not contain JSON');
    expect(() => parseModelJson(undefined)).toThrow();
  });

  it('lets the improver accept fenced replies from Gemini', async () => {
    const generateContent = vi.fn(async () => ({ text: '```json\n{"improvedPrompt":"Better","rationale":["Why"]}\n```' }));
    const result = await new GeminiImprover({ generateContent }, ['m'], 1000, { warn: vi.fn() }).improve('x');
    expect(result).toMatchObject({ improvedPrompt: 'Better', source: 'gemini' });
  });
});

describe('readApiKey', () => {
  it('reads and cleans the key', () => {
    expect(readApiKey({ GEMINI_API_KEY: '  "abc123"  ' })).toBe('abc123');
    expect(readApiKey({ GOOGLE_API_KEY: 'xyz' })).toBe('xyz');
    expect(readApiKey({ GEMINI_API_KEY: '   ' })).toBeNull();
    expect(readApiKey({})).toBeNull();
  });
});

describe('GeminiProbe and GET /api/health/gemini', () => {
  it('reports success with the model and latency, and caches briefly', async () => {
    let time = 1000;
    const generateContent = vi.fn(async () => {
      time += 250;
      return { text: 'OK' };
    });
    const probe = new GeminiProbe({ generateContent }, ['fast-model'], () => time);
    expect(await probe.check()).toEqual({ configured: true, ok: true, model: 'fast-model', latencyMs: 250 });
    await probe.check();
    expect(generateContent).toHaveBeenCalledTimes(1);
    time += 31_000;
    await probe.check();
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('explains failures safely', async () => {
    const probe = new GeminiProbe(
      {
        generateContent: vi.fn(async () => {
          throw Object.assign(new Error('API key not valid. secret-details'), { status: 400 });
        }),
      },
      ['m'],
    );
    const result = await probe.check();
    expect(result).toMatchObject({ configured: true, ok: false });
    expect(result.error).toMatch(/API key was rejected/);
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('says when no key is configured', async () => {
    expect(await new GeminiProbe(null, ['m']).check()).toMatchObject({ configured: false, ok: false });
  });

  it('is exposed over HTTP with 200 when healthy and 503 when not', async () => {
    const healthy = createApp({
      improver: { improve: vi.fn() },
      probe: { check: async () => ({ configured: true, ok: true, model: 'm', latencyMs: 5 }) },
    });
    const ok = await request(healthy).get('/api/health/gemini');
    expect(ok.status).toBe(200);
    expect(ok.headers['cache-control']).toBe('no-store');
    const missing = await request(createApp({ improver: { improve: vi.fn() } })).get('/api/health/gemini');
    expect(missing.status).toBe(503);
  });
});

describe('voice transcription language hints', () => {
  it('gives every language a script', () => {
    for (const language of LANGUAGES) expect(language.script.length).toBeGreaterThan(2);
    expect(findLanguage('hi')?.script).toBe('Devanagari');
    expect(findLanguage('ta')?.script).toBe('Tamil');
  });

  it('forbids translating or romanising', () => {
    expect(TRANSCRIBE_INSTRUCTION).toContain('Do not translate');
    expect(TRANSCRIBE_INSTRUCTION).toContain('Never romanise');
    expect(transcribeInstruction('auto')).toBe(TRANSCRIBE_INSTRUCTION);
  });

  it('names the chosen language and script', async () => {
    expect(transcribeInstruction('ta')).toContain('speaking Tamil');
    expect(transcribeInstruction('pa')).toContain('Gurmukhi script');
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: 'வணக்கம்' }));
    await new GeminiTranscriber({ generateContent }, ['m']).transcribe('A'.repeat(200), 'audio/webm', 'ta');
    const contents = generateContent.mock.calls[0]?.[0].contents as { parts: { text?: string }[] }[];
    expect(contents[0]?.parts[1]?.text).toContain('speaking Tamil');
  });

  it('passes the language from the API to the transcriber', async () => {
    const transcribe = vi.fn(async () => 'নমস্কার');
    const app = createApp({ improver: { improve: vi.fn() }, transcriber: { available: true, transcribe } });
    await request(app)
      .post('/api/transcribe')
      .send({ audio: 'A'.repeat(200), mimeType: 'audio/webm', language: 'bn' });
    expect(transcribe).toHaveBeenCalledWith('A'.repeat(200), 'audio/webm', 'bn');
  });
});
