import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PromptForgeService } from '../graftcode/src/index';

describe('PromptForgeService (Graftcode add-on)', () => {
  it('analyses a prompt with the same engine as the web app', () => {
    const result = PromptForgeService.analyze('Write something about climate change for my class.');
    expect(result.overall).toBe(36);
    expect(result.dimensions).toHaveLength(6);
  });

  it('returns X-ray signals, a rewrite and a verification', () => {
    expect(PromptForgeService.xray('You are a chef. Write a list.').map((signal) => signal.kind)).toContain('role');
    const improved = PromptForgeService.improve('Explain tides');
    expect(improved.source).toBe('rules');
    expect(PromptForgeService.verify('Explain tides', improved.improvedPrompt)).toMatchObject({ passed: true, replaced: false });
  });

  it('lists and applies techniques without exposing internal objects', () => {
    const techniques = PromptForgeService.listTechniques();
    expect(techniques).toHaveLength(6);
    techniques[0]!.name = 'changed';
    expect(PromptForgeService.listTechniques()[0]!.name).not.toBe('changed');
    expect(PromptForgeService.applyTechnique('chain-of-thought', 'What is 17 x 23?')).toContain('step by step');
  });

  it.each([
    ['a non-string', 42],
    ['an empty prompt', '   '],
    ['an oversized prompt', 'a'.repeat(4001)],
  ])('rejects %s with a clear error', (_label, value) => {
    expect(() => PromptForgeService.analyze(value as string)).toThrow(/prompt must/);
  });

  it('rejects unknown techniques and bad technique ids', () => {
    expect(() => PromptForgeService.applyTechnique('nope', 'hi')).toThrow('Unknown pattern');
    expect(() => PromptForgeService.applyTechnique(5 as unknown as string, 'hi')).toThrow('techniqueId must be a string');
  });

  it('keeps the Project Key out of the repository and reads it from the environment', () => {
    const dockerfile = fs.readFileSync('graftcode/Dockerfile', 'utf8');
    expect(dockerfile).toMatch(/--projectKey \\?"\$GRAFTCODE_PROJECT_KEY/);
    expect(dockerfile).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
  });
});
