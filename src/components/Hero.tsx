import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';
import { ForgeDemo } from './ForgeDemo.js';

const STEPS: { id: string; title: UiKey; text: UiKey }[] = [
  { id: 'write', title: 'step.write.title', text: 'step.write.text' },
  { id: 'score', title: 'step.score.title', text: 'step.score.text' },
  { id: 'forge', title: 'step.forge.title', text: 'step.forge.text' },
];

/** Headline, how-it-works steps and the live preview card. */
export function Hero() {
  const { t } = useI18n();
  return (
    <div className="hero theme-dark">
      <div className="hero__copy">
        <p className="hero__badge">
          <span className="hero__badge-new">{t('hero.new')}</span>
          {t('hero.badge')}
        </p>
        <h1 className="hero__title">{t('hero.title')}</h1>
        <p className="lead">{t('hero.lead')}</p>
        <ol className="steps" aria-label={t('hero.howItWorks')}>
          {STEPS.map((step) => (
            <li key={step.id} className="step">
              <span className="step__title">{t(step.title)}</span>
              <span className="step__text">{t(step.text)}</span>
            </li>
          ))}
        </ol>
      </div>
      <ForgeDemo />
    </div>
  );
}
