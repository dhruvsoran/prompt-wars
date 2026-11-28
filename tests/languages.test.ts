import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import { GeminiImprover, languageInstruction, type ContentPart, type GenerateContentClient } from '../server/gemini';
import { FAST_MODELS, fastModelsFromEnv } from '../server/models';
import { answerInstruction, GeminiAnswerRunner } from '../server/runner';
import { GeminiTranscriber, TRANSCRIBE_INSTRUCTION, type Transcriber } from '../server/transcriber';
import { isMostlyNonLatin, LANGUAGE_CODES, LANGUAGES, languageName } from '../shared/languages';

const AUDIO = 'A'.repeat(200);

type GeminiRequest = Parameters<GenerateContentClient['generateContent']>[0];

describe('language helpers', () => {
  it('covers the 12 main Indian languages plus English', () => {
    const codes = LANGUAGES.map((language) => language.code);
    for (const code of ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or', 'ur', 'as']) expect(codes).toContain(code);
    expect(LANGUAGE_CODES[0]).toBe('auto');
  });

  it('names languages, treating auto and unknown codes as none', () => {
    expect(languageName('hi')).toBe('Hindi');
    expect(languageName('auto')).toBeNull();
    expect(languageName(undefined)).toBeNull();
    expect(languageName('xx')).toBeNull();
  });

  it('detects mostly non-Latin text', () => {
    expect(isMostlyNonLatin('मेरे बच्चे के लिए एक कहानी लिखो')).toBe(true);
    expect(isMostlyNonLatin('எனக்கு ஒரு மின்னஞ்சல் எழுது')).toBe(true);
    expect(isMostlyNonLatin('Write a story about AI')).toBe(false);
    expect(isMostlyNonLatin('123 !!')).toBe(false);
  });
});

describe('language-aware Gemini calls', () => {
  it('asks the improver to write in the chosen language', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({
      text: JSON.stringify({ improvedPrompt: 'बेहतर', rationale: ['कारण'], englishVersion: 'Better' }),
    }));
    const improver = new GeminiImprover({ generateContent }, ['m'], 1000, { warn: vi.fn() });
    const result = await improver.improve('story', 'hi');
    expect(generateContent.mock.calls[0]?.[0].config.systemInstruction).toContain('in Hindi');
    expect(result.englishVersion).toBe('Better');
    expect(languageInstruction('auto')).toContain('same language');
  });

  it('caches per language', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: JSON.stringify({ improvedPrompt: 'x', rationale: ['y'] }) }));
    const improver = new GeminiImprover({ generateContent }, ['m'], 1000, { warn: vi.fn() });
    await improver.improve('story', 'hi');
    await improver.improve('story', 'ta');
    await improver.improve('story', 'hi');
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('asks the test drive to answer in the chosen language', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: 'उत्तर' }));
    await new GeminiAnswerRunner({ generateContent }, ['m']).run('prompt', 'hi');
    expect(generateContent.mock.calls[0]?.[0].config.systemInstruction).toBe(answerInstruction('hi'));
    expect(answerInstruction('hi')).toContain('Answer in Hindi');
  });

  it('uses lighter models first for speed', () => {
    expect(FAST_MODELS[0]).toContain('flash-lite');
    expect(fastModelsFromEnv({ GEMINI_FAST_MODEL: 'custom' })[0]).toBe('custom');
  });
});

describe('POST /api/improve with a language', () => {
  it('passes the language through and scores the English version', async () => {
    const improve = vi.fn(async () => ({
      improvedPrompt: 'आप एक शिक्षक हैं।',
      englishVersion: 'You are a teacher. Write a list of 5 points for students, for example: photosynthesis.',
      rationale: ['r'],
      source: 'gemini' as const,
    }));
    const response = await request(createApp({ improver: { improve } }))
      .post('/api/improve')
      .send({ prompt: 'कहानी', language: 'hi' });
    expect(response.status).toBe(200);
    expect(improve).toHaveBeenCalledWith('कहानी', 'hi', 'general');
    expect(response.body.analysis.overall).toBeGreaterThan(50);
  });

  it('defaults to auto and rejects unknown languages', async () => {
    const improve = vi.fn(async () => ({ improvedPrompt: 'x', rationale: ['r'], source: 'rules' as const }));
    const app = createApp({ improver: { improve } });
    await request(app).post('/api/improve').send({ prompt: 'hello' });
    expect(improve).toHaveBeenCalledWith('hello', 'auto', 'general');
    const bad = await request(app).post('/api/improve').send({ prompt: 'hello', language: 'klingon' });
    expect(bad.status).toBe(400);
  });
});

describe('POST /api/transcribe', () => {
  const improver = { improve: vi.fn() };
  const fake = (text: string | Error): Transcriber => ({
    available: true,
    transcribe: vi.fn(async () => {
      if (text instanceof Error) throw text;
      return text;
    }),
  });

  it('returns the transcript', async () => {
    const transcriber = fake('मुझे एक कविता लिखो');
    const response = await request(createApp({ improver, transcriber }))
      .post('/api/transcribe')
      .send({ audio: AUDIO, mimeType: 'audio/webm;codecs=opus' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ text: 'मुझे एक कविता लिखो' });
  });

  it('accepts audio bigger than the normal 16kb JSON limit', async () => {
    const response = await request(createApp({ improver, transcriber: fake('ok') }))
      .post('/api/transcribe')
      .send({ audio: 'A'.repeat(500_000), mimeType: 'audio/webm' });
    expect(response.status).toBe(200);
  });

  it.each([
    ['a non-audio type', { audio: AUDIO, mimeType: 'text/html' }],
    ['non-base64 audio', { audio: '<script>'.repeat(20), mimeType: 'audio/webm' }],
    ['too-short audio', { audio: 'AAAA', mimeType: 'audio/webm' }],
  ])('rejects %s', async (_label, body) => {
    const response = await request(createApp({ improver, transcriber: fake('x') }))
      .post('/api/transcribe')
      .send(body);
    expect(response.status).toBe(400);
  });

  it('returns 503 without a key and 502 with a safe message on failure', async () => {
    const off = await request(createApp({ improver })).post('/api/transcribe').send({ audio: AUDIO, mimeType: 'audio/webm' });
    expect(off.status).toBe(503);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failed = await request(createApp({ improver, transcriber: fake(Object.assign(new Error('secret'), { status: 429 })) }))
      .post('/api/transcribe')
      .send({ audio: AUDIO, mimeType: 'audio/webm' });
    expect(failed.status).toBe(502);
    expect(failed.body.error).toMatch(/rate limit/);
    warn.mockRestore();
  });
});

describe('GeminiTranscriber', () => {
  it('sends the audio inline with the transcription instruction', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: ' "नमस्ते दुनिया" ' }));
    const transcriber = new GeminiTranscriber({ generateContent }, ['m']);
    expect(transcriber.available).toBe(true);
    expect(await transcriber.transcribe(AUDIO, 'audio/webm;codecs=opus')).toBe('नमस्ते दुनिया');
    const contents = generateContent.mock.calls[0]?.[0].contents as { parts: ContentPart[] }[];
    const parts = contents[0]!.parts;
    expect(parts[0]!.inlineData).toEqual({ mimeType: 'audio/webm', data: AUDIO });
    expect(parts[1]!.text).toBe(TRANSCRIBE_INSTRUCTION);
  });

  it('is unavailable without a client', async () => {
    const transcriber = new GeminiTranscriber(null, ['m']);
    expect(transcriber.available).toBe(false);
    await expect(transcriber.transcribe(AUDIO, 'audio/webm')).rejects.toThrow('GEMINI_API_KEY');
  });
});
