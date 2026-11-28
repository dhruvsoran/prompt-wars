import { LANGUAGES } from '../../shared/languages.js';
import { useI18n } from '../i18n.js';

/** A gently scrolling strip of every supported language, in its own script. */
export function LanguageMarquee() {
  const { t } = useI18n();
  return (
    <section className="marquee" aria-labelledby="marquee-heading">
      <h2 id="marquee-heading" className="marquee__title">
        {t('marquee.title', { count: LANGUAGES.length })}
      </h2>
      <div className="marquee__viewport">
        <ul className="marquee__track">
          {LANGUAGES.map((language) => (
            <li key={language.code} className="marquee__item" lang={language.code}>
              {language.native}
            </li>
          ))}
        </ul>
        <ul className="marquee__track" aria-hidden="true">
          {LANGUAGES.map((language) => (
            <li key={language.code} className="marquee__item" lang={language.code}>
              {language.native}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
