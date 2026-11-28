/** Languages PromptForge can write improved prompts and test-drive answers in. */
export interface Language {
  code: string;
  name: string;
  /** The language's own name, in its own script. */
  native: string;
  /** Writing system used for transcripts. */
  script: string;
}

export const AUTO_LANGUAGE = 'auto';

export const LANGUAGES: readonly Language[] = [
  { code: 'en', name: 'English', native: 'English', script: 'Latin' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'Odia' },
  { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Urdu (Perso-Arabic Nastaliq)' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', script: 'Assamese (Bengali-Assamese)' },
  { code: 'es', name: 'Spanish', native: 'Español', script: 'Latin' },
  { code: 'fr', name: 'French', native: 'Français', script: 'Latin' },
  { code: 'de', name: 'German', native: 'Deutsch', script: 'Latin' },
  { code: 'ja', name: 'Japanese', native: '日本語', script: 'Japanese (kanji and kana)' },
  { code: 'zh', name: 'Chinese', native: '中文', script: 'Simplified Chinese' },
  { code: 'ar', name: 'Arabic', native: 'العربية', script: 'Arabic' },
];

export const LANGUAGE_CODES = [AUTO_LANGUAGE, ...LANGUAGES.map((language) => language.code)] as [string, ...string[]];

export function languageName(code: string | undefined): string | null {
  if (!code || code === AUTO_LANGUAGE) return null;
  return LANGUAGES.find((language) => language.code === code)?.name ?? null;
}

/**
 * True when most letters are outside the Latin alphabet (e.g. Devanagari,
 * Tamil, Arabic). The live keyword scoring only understands English.
 */
export function isMostlyNonLatin(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return false;
  const latin = letters.filter((letter) => /\p{Script=Latin}/u.test(letter)).length;
  return latin / letters.length < 0.5;
}

export function findLanguage(code: string | undefined): Language | undefined {
  return LANGUAGES.find((language) => language.code === code);
}
