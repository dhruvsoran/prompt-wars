import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import type { Improver } from '../server/gemini';
import { MAX_PROMPT_LENGTH } from '../shared/analyzer';

const fakeImprover: Improver = {
  improve: vi.fn(async (prompt: string) => ({
    improvedPrompt: `You are an expert. ${prompt} Format the answer as a bullet list.`,
    rationale: ['Added a role.'],
    source: 'gemini' as const,
  })),
};

describe('API', () => {
  const app = createApp({ improver: fakeImprover });

  it('GET /api/health reports ok', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', testDrive: false, voice: false, judge: false });
  });

  it('GET /api/patterns returns the cacheable pattern library', async () => {
    const response = await request(app).get('/api/patterns');
    expect(response.status).toBe(200);
    expect(response.body.patterns.length).toBeGreaterThan(0);
    expect(response.headers['cache-control']).toContain('max-age=3600');
  });

  it('POST /api/analyze scores a prompt', async () => {
    const response = await request(app).post('/api/analyze').send({ prompt: 'Write a poem' });
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('overall');
    expect(response.body.dimensions).toHaveLength(6);
  });

  it('POST /api/improve returns the rewrite with a fresh analysis', async () => {
    const response = await request(app).post('/api/improve').send({ prompt: 'Explain gravity' });
    expect(response.status).toBe(200);
    expect(response.body.source).toBe('gemini');
    expect(response.body.improvedPrompt).toContain('Explain gravity');
    expect(response.body.analysis.overall).toBeGreaterThan(0);
  });

  it.each([
    ['a missing prompt', {}],
    ['a non-string prompt', { prompt: 42 }],
    ['an empty prompt', { prompt: '   ' }],
    ['an oversized prompt', { prompt: 'a'.repeat(MAX_PROMPT_LENGTH + 1) }],
  ])('rejects %s with 400', async (_label, body) => {
    for (const route of ['/api/analyze', '/api/improve']) {
      const response = await request(app).post(route).send(body);
      expect(response.status).toBe(400);
      expect(response.body.error).toEqual(expect.any(String));
    }
  });

  it('rejects malformed JSON without leaking details', async () => {
    const response = await request(app).post('/api/analyze').set('Content-Type', 'application/json').send('{"prompt":');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid request body' });
  });

  it('rejects bodies larger than 16kb', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .send({ prompt: 'a'.repeat(20_000) });
    expect(response.status).toBe(413);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const response = await request(app).get('/api/nope');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not found' });
  });

  it('returns 500 without internals when the improver crashes', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const crashingApp = createApp({
      improver: {
        improve: async () => {
          throw new Error('secret internal detail');
        },
      },
    });
    const response = await request(crashingApp).post('/api/improve').send({ prompt: 'hi there' });
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('secret');
    errorSpy.mockRestore();
  });

  it('sets security headers and hides the framework', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['permissions-policy']).toContain('microphone=(self)');
    expect(response.headers['permissions-policy']).toContain('camera=()');
  });

  it('rate-limits abusive clients', async () => {
    const limited = createApp({ improver: fakeImprover, rateLimitPerMinute: 2 });
    await request(limited).get('/api/health');
    await request(limited).get('/api/health');
    const response = await request(limited).get('/api/health');
    expect(response.status).toBe(429);
  });
});

describe('static hosting', () => {
  let dir: string;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promptforge-'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>PromptForge</title>');
    fs.writeFileSync(path.join(dir, 'app.js'), 'console.log(1)');
  });

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('serves assets with long-lived cache headers', async () => {
    const app = createApp({ improver: fakeImprover, staticDir: dir });
    const response = await request(app).get('/app.js');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toContain('immutable');
  });

  it('falls back to index.html for client routes without caching it', async () => {
    const app = createApp({ improver: fakeImprover, staticDir: dir });
    const response = await request(app).get('/some/page');
    expect(response.status).toBe(200);
    expect(response.text).toContain('PromptForge');
    expect(response.headers['cache-control']).toBe('no-cache');
  });
});
