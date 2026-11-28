// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app';
import type { GenerateContentClient } from '../server/gemini';
import { GeminiUiTranslator, translateInstruction } from '../server/uiTranslator';
import { formatText, mergeTranslation, placeholdersOf, UI_STRINGS, UI_STRINGS_VERSION } from '../shared/uiStrings';
import App from '../src/App';
import { englishT } from '../src/i18n';

type GeminiRequest = Parameters<GenerateContentClient['generateContent']>[0];

const HINDI = {
  'hero.title': 'कच्चे प्रॉम्प्ट अंदर, निखरे प्रॉम्प्ट बाहर।',
  'editor.improve': 'AI से बेहतर बनाएं',
  'editor.characters': '{count} / {max} अक्षर',
  'marquee.title': '{count} भाषाओं में लिखें या बोलें',
};

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = 'en';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('UI string helpers', () => {
  it('formats placeholders and leaves unknown ones alone', () => {
    expect(formatText('{count} / {max} characters', { count: 3, max: 10 })).toBe('3 / 10 characters');
    expect(formatText('Hello {name}')).toBe('Hello {name}');
    expect(englishT('editor.characters', { count: 1, max: 2 })).toBe('1 / 2 characters');
  });

  it('lists placeholders', () => {
    expect(placeholdersOf('{b} and {a}')).toEqual(['a', 'b']);
  });

  it('keeps good translations and falls back to English for bad ones', () => {
    const merged = mergeTranslation({
      'hero.title': 'नया शीर्षक',
      'editor.characters': 'अक्षर', // lost its placeholders
      'editor.improve': '   ', // empty
      'unknown.key': 'ignored',
    });
    expect(merged['hero.title']).toBe('नया शीर्षक');
    expect(merged['editor.characters']).toBe(UI_STRINGS['editor.characters']);
    expect(merged['editor.improve']).toBe(UI_STRINGS['editor.improve']);
    expect(Object.keys(merged)).toHaveLength(Object.keys(UI_STRINGS).length);
  });
});

describe('GeminiUiTranslator', () => {
  it('translates once per language and shares in-flight requests', async () => {
    const generateContent = vi.fn(async (_request: GeminiRequest) => ({ text: JSON.stringify(HINDI) }));
    const translator = new GeminiUiTranslator({ generateContent }, ['m']);
    const [first, second] = await Promise.all([translator.translate('hi'), translator.translate('hi')]);
    await translator.translate('hi');
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(first['hero.title']).toBe(HINDI['hero.title']);
    expect(second['hero.badge']).toBe(UI_STRINGS['hero.badge']);
    const config = generateContent.mock.calls[0]?.[0].config;
    expect(config?.systemInstruction).toBe(translateInstruction('Hindi', 'Devanagari'));
    expect(config?.responseMimeType).toBe('application/json');
  });

  it('returns English for English and needs a client otherwise', async () => {
    const off = new GeminiUiTranslator(null, ['m']);
    expect((await off.translate('en'))['hero.title']).toBe(UI_STRINGS['hero.title']);
    await expect(off.translate('ta')).rejects.toThrow('GEMINI_API_KEY');
  });

  it('rejects replies that are not an object and retries next time', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: '["nope"]' })
      .mockResolvedValueOnce({ text: JSON.stringify(HINDI) });
    const translator = new GeminiUiTranslator({ generateContent }, ['m']);
    await expect(translator.translate('hi')).rejects.toThrow('not a JSON object');
    expect((await translator.translate('hi'))['hero.title']).toBe(HINDI['hero.title']);
  });
});

describe('GET /api/ui/:language', () => {
  const improver = { improve: vi.fn() };

  it('returns the translated dictionary with a version', async () => {
    const translate = vi.fn(async () => ({ ...UI_STRINGS, ...HINDI }));
    const response = await request(createApp({ improver, uiTranslator: { available: true, translate } })).get('/api/ui/hi');
    expect(response.status).toBe(200);
    expect(response.body.version).toBe(UI_STRINGS_VERSION);
    expect(response.body.strings['hero.title']).toBe(HINDI['hero.title']);
  });

  it('rejects English and unknown languages, and reports problems safely', async () => {
    const translator = { available: true, translate: vi.fn() };
    expect((await request(createApp({ improver, uiTranslator: translator })).get('/api/ui/en')).status).toBe(400);
    expect((await request(createApp({ improver, uiTranslator: translator })).get('/api/ui/xx')).status).toBe(400);
    expect((await request(createApp({ improver })).get('/api/ui/hi')).status).toBe(503);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failing = {
      available: true,
      translate: vi.fn(async () => {
        throw new Error('secret');
      }),
    };
    const failed = await request(createApp({ improver, uiTranslator: failing })).get('/api/ui/hi');
    expect(failed.status).toBe(502);
    expect(JSON.stringify(failed.body)).not.toContain('secret');
    warn.mockRestore();
  });
});

describe('whole-site translation in the app', () => {
  function mockUi(ok = true) {
    const fetchMock = vi.fn(async (url: string) =>
      url === '/api/ui/hi'
        ? { ok, status: ok ? 200 : 502, json: async () => (ok ? { language: 'hi', strings: { ...UI_STRINGS, ...HINDI } } : { error: 'x' }) }
        : { ok: true, status: 200, json: async () => ({ status: 'ok' }) },
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('translates the page when a language is chosen in the header', async () => {
    mockUi();
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Site language'), 'hi');
    expect(await screen.findByRole('heading', { level: 1, name: HINDI['hero.title'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: HINDI['editor.improve'] })).toBeInTheDocument();
    expect(screen.getByText('0 / 4000 अक्षर')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByLabelText('Language')).toHaveValue('hi');
    expect(window.localStorage.getItem(`promptforge:ui:hi:v${UI_STRINGS_VERSION}`)).toContain(HINDI['hero.title']);
  });

  it('uses the saved translation without asking the server again', async () => {
    window.localStorage.setItem(`promptforge:ui:hi:v${UI_STRINGS_VERSION}`, JSON.stringify(HINDI));
    const fetchMock = mockUi();
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Language'), 'hi');
    expect(await screen.findByRole('heading', { level: 1, name: HINDI['hero.title'] })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/ui/hi')).toBe(false);
  });

  it('stays in English and says so when translation fails', async () => {
    mockUi(false);
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Site language'), 'hi');
    expect(await screen.findByText(/Could not translate the site right now/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: UI_STRINGS['hero.title'] })).toBeInTheDocument();
  });

  it('goes back to English when English is chosen', async () => {
    mockUi();
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Site language'), 'hi');
    await screen.findByRole('heading', { level: 1, name: HINDI['hero.title'] });
    await user.selectOptions(screen.getByLabelText('Site language'), 'auto');
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: UI_STRINGS['hero.title'] })).toBeInTheDocument());
    expect(document.documentElement.lang).toBe('en');
  });
});
