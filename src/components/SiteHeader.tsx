import { useId } from 'react';
import { AUTO_LANGUAGE, LANGUAGES } from '../../shared/languages.js';
import { useI18n } from '../i18n.js';

interface SiteHeaderProps {
  language: string;
  onLanguageChange: (language: string) => void;
}

/** Sticky brand header with the site-language switcher. */
export function SiteHeader({ language, onLanguageChange }: SiteHeaderProps) {
  const { t, status } = useI18n();
  const selectId = useId();
  return (
    <header className="site-header theme-dark">
      <p className="logo">
        <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path d="M4 12h18l6-4v6l-6 2H18l2 8h4v4H8v-4h4l2-8H8a4 4 0 0 1-4-4z" />
        </svg>
        <span className="logo__name">PromptForge</span>
        <span className="logo__by">by Prithv-E</span>
      </p>
      <div className="header-right">
        <p className="tagline">
          <span className="tagline__dot" aria-hidden="true" />
          {t('header.tagline')}
        </p>
        <label className="site-language" htmlFor={selectId}>
          <span className="visually-hidden">{t('header.siteLanguage')}</span>
          <svg className="site-language__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8ZM12 4c.8 1.1 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.9 1.9-4ZM4.3 14a8 8 0 0 1 0-4h3.3a16.5 16.5 0 0 0 0 4H4.3Zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16ZM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.3 6.7 8 8Zm4 12c-.8-1.1-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.9-1.9 4Zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4Zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6ZM16.4 14a16.5 16.5 0 0 0 0-4h3.3a8 8 0 0 1 0 4h-3.3Z" />
          </svg>
          <select id={selectId} className="site-language__select" value={language} onChange={(event) => onLanguageChange(event.target.value)}>
            <option value={AUTO_LANGUAGE}>English</option>
            {LANGUAGES.filter((item) => item.code !== 'en').map((item) => (
              <option key={item.code} value={item.code}>
                {item.native}
              </option>
            ))}
          </select>
        </label>
      </div>
      {status === 'loading' && (
        <p className="translate-status" role="status">
          <span className="spinner spinner--light" aria-hidden="true" />
          {t('header.translating')}
        </p>
      )}
      {status === 'error' && (
        <p className="translate-status translate-status--error" role="status">
          {t('header.translateFailed')}
        </p>
      )}
    </header>
  );
}
