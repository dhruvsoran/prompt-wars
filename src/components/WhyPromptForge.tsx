import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';

const ROWS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9'] as const;

/** Answers "why not just ask a chatbot?" with a plain feature comparison. */
export function WhyPromptForge() {
  const { t } = useI18n();
  const cell = (row: string, column: 'feature' | 'chatbot' | 'forge') => t(`why.${row}.${column}` as UiKey);
  return (
    <section className="why" aria-labelledby="why-heading" data-reveal>
      <h2 id="why-heading">{t('why.title')}</h2>
      <p className="muted why__lead">{t('why.lead')}</p>
      <div className="why__scroll" role="region" aria-label={t('why.region')} tabIndex={0}>
        <table className="why__table">
          <thead>
            <tr>
              <th scope="col">{t('why.need')}</th>
              <th scope="col">{t('why.chatbot')}</th>
              <th scope="col">PromptForge</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row}>
                <th scope="row">{cell(row, 'feature')}</th>
                <td className="why__no">{cell(row, 'chatbot')}</td>
                <td className="why__yes">{cell(row, 'forge')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
