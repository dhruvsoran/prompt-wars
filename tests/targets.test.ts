import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import { GeminiImprover, type GenerateContentClient } from '../server/gemini';
import { DEFAULT_TARGET, TARGETS, targetGuidance } from '../shared/targets';

type GeminiRequest = Parameters<GenerateContentClient['generateContent']>[0];

describe('targets', () => {
  it('offer the main assistants and image generators', () => {
    expect(TARGETS.map((target) => target.id)).toEqual(['general', 'chatgpt', 'gemini', 'claude', 'image']);
    expect(DEFAULT_TARGET).toBe('general');
  });

  it('fall back to general guidance for unknown ids', () => {
    expect(targetGuidance('nope')).toBe(targetGuidance('general'));
    expect(targetGuidance('claude')).toContain('XML');
    expect(targetGuidance('image')).toContain('lighting');
  });

  it('are passed to Gemini and cached separately', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: JSON.stringify({ improvedPrompt: 'x', rationale: ['y'] }) }));
    const improver = new GeminiImprover({ generateContent }, ['m'], 1000, { warn: vi.fn() });
    await improver.improve('a cat', 'auto', 'image');
    await improver.improve('a cat', 'auto', 'claude');
    await improver.improve('a cat', 'auto', 'image');
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0]?.[0].config.systemInstruction).toContain('image generator');
  });

  it('are validated by the API', async () => {
    const improve = vi.fn(async () => ({ improvedPrompt: 'x', rationale: ['r'], source: 'rules' as const }));
    const app = createApp({ improver: { improve } });
    expect((await request(app).post('/api/improve').send({ prompt: 'a cat', target: 'image' })).status).toBe(200);
    expect(improve).toHaveBeenCalledWith('a cat', 'auto', 'image');
    expect((await request(app).post('/api/improve').send({ prompt: 'a cat', target: 'skynet' })).status).toBe(400);
  });
});
