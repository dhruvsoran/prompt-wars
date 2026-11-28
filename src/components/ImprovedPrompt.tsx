import type { ImproveResponse } from '../api.js';
import { useI18n } from '../i18n.js';

interface ImprovedPromptProps {
  result: ImproveResponse;
  originalScore: number;
  copied: boolean;
  onCopy: () => void;
  onUse: () => void;
}

function HeatBar({ label, score, variant }: { label: string; score: number; variant: 'before' | 'after' }) {
  return (
    <div className={`compare__row compare__row--${variant}`}>
      <span className="compare__label">{label}</span>
      <span className="compare__track" aria-hidden="true">
        <span className="compare__fill" style={{ width: `${score}%` }} />
      </span>
      <span className="compare__score">{score}</span>
    </div>
  );
}

export function ImprovedPrompt({ result, originalScore, copied, onCopy, onUse }: ImprovedPromptProps) {
  const newScore = result.analysis.overall;
  const gain = newScore - originalScore;
  const { t } = useI18n();
  const newTab = <span className="visually-hidden"> {t('improved.newTab')}</span>;
  return (
    <section className="panel panel--forged reveal" aria-labelledby="improved-heading">
      <h2 id="improved-heading">{t('improved.title')}</h2>
      <p className="panel__summary">
        {result.source === 'gemini' ? t('improved.byGemini') : t('improved.byRules')}{' '}
        <strong className="gain">
          {originalScore} → {newScore}
          {gain > 0 ? ` (+${gain})` : ''}
        </strong>
      </p>
      {result.notice && (
        <p className="notice">
          {result.notice} {t('improved.fallback')}
        </p>
      )}

      <div className="compare" role="group" aria-label={t('improved.compare', { before: originalScore, after: newScore })}>
        <HeatBar label={t('improved.before')} score={originalScore} variant="before" />
        <HeatBar label={t('improved.after')} score={newScore} variant="after" />
      </div>

      <pre className="forged" role="region" tabIndex={0} aria-label={t('improved.text')}>
        {result.improvedPrompt}
      </pre>
      <div className="actions">
        <button type="button" className={copied ? 'button button--molten button--done' : 'button button--molten'} onClick={onCopy}>
          {copied ? t('improved.copied') : t('improved.copy')}
        </button>
        <button type="button" className="button button--ghost" onClick={onUse}>
          {t('improved.edit')}
        </button>
      </div>
      <p className="open-in">
        <span className="muted">{t('improved.useNow')}</span>
        <a
          className="open-in__link"
          href={`https://chatgpt.com/?q=${encodeURIComponent(result.improvedPrompt)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('improved.openChatgpt')}
          {newTab}
        </a>
        <a
          className="open-in__link"
          href={`https://claude.ai/new?q=${encodeURIComponent(result.improvedPrompt)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('improved.openClaude')}
          {newTab}
        </a>
        <a className="open-in__link" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" onClick={onCopy}>
          {t('improved.openGemini')}
          {newTab}
        </a>
      </p>
      <h3>{t('improved.why')}</h3>
      <ul className="rationale">
        {result.rationale.map((reason, index) => (
          <li key={`${index}-${reason}`}>{reason}</li>
        ))}
      </ul>
    </section>
  );
}
