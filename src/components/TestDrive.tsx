import type { Verdict } from '../api.js';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds.js';
import type { DriveState, JudgeState } from '../hooks/useTestDrive.js';
import { markdownToPlainText } from '../plainText.js';
import { useI18n } from '../i18n.js';
import type { UiKey } from '../../shared/uiStrings.js';

interface TestDriveProps {
  drive: DriveState;
  judge: JudgeState;
  onRun: () => void;
}

const CRITERIA: { key: keyof Verdict['ratings']['original']; label: UiKey }[] = [
  { key: 'relevance', label: 'verdict.relevance' },
  { key: 'specificity', label: 'verdict.specificity' },
  { key: 'structure', label: 'verdict.structure' },
  { key: 'usefulness', label: 'verdict.usefulness' },
];

function VerdictCard({ verdict }: { verdict: Verdict }) {
  const { t } = useI18n();
  const headline =
    verdict.winner === 'tie' ? t('verdict.tie') : verdict.winner === 'improved' ? t('verdict.improvedWins') : t('verdict.originalWins');
  return (
    <div className={`verdict verdict--${verdict.winner} reveal`}>
      <div className="verdict__head">
        <p className="verdict__title">
          <span className="verdict__badge" aria-hidden="true">
            ⚖
          </span>
          {t('verdict.title', { headline })}
        </p>
        <p className="verdict__scores">
          <span className={verdict.winner === 'improved' ? 'verdict__score verdict__score--win' : 'verdict__score'}>
            {t('verdict.improved')} {verdict.scores.improved}
          </span>
          <span className={verdict.winner === 'original' ? 'verdict__score verdict__score--win' : 'verdict__score'}>
            {t('verdict.original')} {verdict.scores.original}
          </span>
        </p>
      </div>
      <p className="verdict__reason">{verdict.reason}</p>
      {verdict.winner !== 'improved' && (
        <p className="verdict__advice">{verdict.winner === 'original' ? t('verdict.adviceOriginal') : t('verdict.adviceTie')}</p>
      )}
      <table className="verdict__table">
        <caption className="visually-hidden">{t('verdict.caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('verdict.criterion')}</th>
            <th scope="col">{t('verdict.original')}</th>
            <th scope="col">{t('verdict.improved')}</th>
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map(({ key, label }) => (
            <tr key={key}>
              <th scope="row">{t(label)}</th>
              <td>{verdict.ratings.original[key]}/10</td>
              <td>{verdict.ratings.improved[key]}/10</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted verdict__note">{t('verdict.note')}</p>
    </div>
  );
}

/** Pipeline stages 4 and 5: side-by-side answers and the blind judge's verdict. */
export function TestDrive({ drive, judge, onRun }: TestDriveProps) {
  const { t } = useI18n();
  const isLoading = drive.phase === 'running';
  const seconds = useElapsedSeconds(isLoading || judge.phase === 'running');
  const answers = drive.answers;

  return (
    <section className="drive reveal" aria-labelledby="drive-heading" aria-busy={isLoading || judge.phase === 'running'}>
      <div className="drive__head">
        <div>
          <h2 id="drive-heading">{t('drive.title')}</h2>
          <p className="muted">{t('drive.desc')}</p>
        </div>
        <button type="button" className="button button--molten" onClick={onRun} disabled={isLoading || judge.phase === 'running'}>
          {isLoading && <span className="spinner" aria-hidden="true" />}
          {isLoading ? t('drive.running') : drive.phase === 'done' ? t('drive.again') : t('drive.run')}
        </button>
      </div>

      {drive.phase === 'error' && (
        <p className="error" role="alert">
          {drive.error}
        </p>
      )}

      {isLoading && <p className="muted drive__wait">{t('drive.wait', { seconds })}</p>}

      {(isLoading || drive.phase === 'done') && (
        <div className="drive__grid">
          <article className="answer answer--before" aria-labelledby="answer-before">
            <h3 id="answer-before">{t('drive.originalAnswer')}</h3>
            {answers ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label={t('drive.originalRegion')}>
                {markdownToPlainText(answers.original)}
              </div>
            ) : (
              <div className="answer__skeleton" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            )}
          </article>
          <article className="answer answer--after" aria-labelledby="answer-after">
            <h3 id="answer-after">{t('drive.improvedAnswer')}</h3>
            {answers ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label={t('drive.improvedRegion')}>
                {markdownToPlainText(answers.improved)}
              </div>
            ) : (
              <div className="answer__skeleton" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            )}
          </article>
        </div>
      )}

      {judge.phase === 'running' && <p className="muted drive__wait">{t('judge.wait', { seconds })}</p>}
      {judge.phase === 'error' && (
        <p className="notice">
          {t('judge.unavailable')} {judge.error}
        </p>
      )}
      {judge.phase === 'done' && judge.verdict && <VerdictCard verdict={judge.verdict} />}

      <p className="visually-hidden" role="status" aria-live="polite">
        {isLoading
          ? 'Running both prompts through Gemini…'
          : judge.phase === 'running'
            ? 'Both answers are ready. The judge is scoring them.'
            : judge.phase === 'done' && judge.verdict
              ? `Judge verdict: ${judge.verdict.winner} wins, improved ${judge.verdict.scores.improved}, original ${judge.verdict.scores.original}.`
              : drive.phase === 'done'
                ? 'Both answers are ready.'
                : ''}
      </p>
    </section>
  );
}
