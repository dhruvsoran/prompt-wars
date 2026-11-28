import { useI18n } from '../i18n.js';
/** Placeholder shown while Gemini rewrites the prompt. Progress is also announced via the status region. */
export function ForgingPanel({ seconds = 0 }: { seconds?: number }) {
  const { t } = useI18n();
  return (
    <section className="panel panel--forged forging" aria-labelledby="forging-heading">
      <h2 id="forging-heading">{t('forging.title')}</h2>
      <p className="panel__summary">
        {t('forging.desc')} <span className="elapsed">{seconds}s</span>
        {seconds >= 6 && <span> {t('forging.slow')}</span>}
      </p>
      <div className="forging__bar" aria-hidden="true" />
      <div className="forging__lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}
