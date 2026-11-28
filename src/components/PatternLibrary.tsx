import { PROMPT_PATTERNS } from '../../shared/patterns.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';

interface PatternLibraryProps {
  onApply: (patternId: string) => void;
}

export function PatternLibrary({ onApply }: PatternLibraryProps) {
  const { t } = useI18n();
  return (
    <section className="techniques" aria-labelledby="patterns-heading" data-reveal>
      <h2 id="patterns-heading">{t('techniques.title')}</h2>
      <p className="muted">{t('techniques.desc')}</p>
      <ul className="technique-list">
        {PROMPT_PATTERNS.map((pattern) => {
          const name = t(`pattern.${pattern.id}.name` as UiKey);
          return (
            <li key={pattern.id} className="technique">
              <h3 className="technique__name">{name}</h3>
              <p className="technique__description">{t(`pattern.${pattern.id}.description` as UiKey)}</p>
              <button
                type="button"
                className="button button--ghost button--small"
                onClick={() => onApply(pattern.id)}
                aria-label={t('techniques.applyLabel', { name })}
              >
                {t('techniques.apply')}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
