import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AUTO_LANGUAGE } from '../shared/languages.js';
import { formatText, UI_STRINGS, UI_STRINGS_VERSION, type UiDictionary, type UiKey } from '../shared/uiStrings.js';

export type TranslateFn = (key: UiKey, values?: Record<string, string | number>) => string;
export type TranslationStatus = 'idle' | 'loading' | 'ready' | 'error';

interface I18nValue {
  t: TranslateFn;
  status: TranslationStatus;
  /** The language the interface is currently shown in ('en' when not translated). */
  uiLanguage: string;
}

/** English translator, used outside a provider (and as the default). */
export const englishT: TranslateFn = (key, values) => formatText(UI_STRINGS[key], values);

const I18nContext = createContext<I18nValue>({ t: englishT, status: 'idle', uiLanguage: 'en' });

const cacheKey = (language: string) => `promptforge:ui:${language}:v${UI_STRINGS_VERSION}`;

function readCache(language: string): UiDictionary | null {
  try {
    const raw = window.localStorage.getItem(cacheKey(language));
    return raw ? ({ ...UI_STRINGS, ...(JSON.parse(raw) as Partial<UiDictionary>) } as UiDictionary) : null;
  } catch {
    return null;
  }
}

function writeCache(language: string, strings: UiDictionary): void {
  try {
    window.localStorage.setItem(cacheKey(language), JSON.stringify(strings));
  } catch {
    /* storage full or blocked: translation still works for this visit */
  }
}

/**
 * Shows the whole interface in `language`. English needs no request; other
 * languages are fetched once from /api/ui (translated by Gemini) and cached.
 */
export function I18nProvider({ language, children }: { language: string; children: ReactNode }) {
  const wanted = language === AUTO_LANGUAGE ? 'en' : language;
  const [state, setState] = useState<{ language: string; strings: UiDictionary; status: TranslationStatus }>({
    language: 'en',
    strings: UI_STRINGS,
    status: 'idle',
  });

  useEffect(() => {
    if (wanted === 'en') {
      setState({ language: 'en', strings: UI_STRINGS, status: 'idle' });
      return;
    }
    const cached = readCache(wanted);
    if (cached) {
      setState({ language: wanted, strings: cached, status: 'ready' });
      return;
    }
    const controller = new AbortController();
    setState((current) => ({ ...current, status: 'loading' }));
    fetch(`/api/ui/${wanted}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json()) as { strings?: UiDictionary };
        if (!response.ok || !body.strings) throw new Error('translation failed');
        const strings = { ...UI_STRINGS, ...body.strings };
        writeCache(wanted, strings);
        setState({ language: wanted, strings, status: 'ready' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ language: 'en', strings: UI_STRINGS, status: 'error' });
      });
    return () => controller.abort();
  }, [wanted]);

  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  const value = useMemo<I18nValue>(
    () => ({
      t: (key, values) => formatText(state.strings[key] ?? UI_STRINGS[key], values),
      status: state.status,
      uiLanguage: state.language,
    }),
    [state],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
