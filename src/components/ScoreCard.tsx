import type { AnalysisResult, Issue } from '../../shared/analyzer.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n, type TranslateFn } from '../i18n.js';
import { RadarChart } from './RadarChart.js';

interface ScoreCardProps {
  analysis: AnalysisResult;
  headingId: string;
}

/** Issue text in the interface language (vague-word issues keep the detected words). */
function issueText(issue: Issue, t: TranslateFn): string {
  if (issue.id === 'empty') return t('issue.empty');
  if (issue.id === 'too-short') return t('issue.tooShort');
  if (issue.id.startsWith('missing-')) {
    const dimension = issue.id.slice('missing-'.length);
    return `${t(`dim.${dimension}` as UiKey)}: ${t(`tip.${dimension}` as UiKey)}`;
  }
  return issue.message;
}

export function ScoreCard({ analysis, headingId }: ScoreCardProps) {
  const { t } = useI18n();
  const present = analysis.dimensions.filter((dimension) => dimension.passed).length;

  return (
    <section className="panel" aria-labelledby={headingId}>
      <h2 id={headingId}>{t('score.title')}</h2>
      <p className="panel__summary">
        <strong className="panel__score">{analysis.overall}/100</strong>{' '}
        {t('score.summary', { grade: t(`grade.${analysis.grade}` as UiKey), present, words: analysis.wordCount })}
      </p>

      <div className="score-visual">
        <RadarChart dimensions={analysis.dimensions} />
      </div>

      <ul className="blocks">
        {analysis.dimensions.map((dimension) => (
          <li key={dimension.id} className={dimension.passed ? 'block block--pass' : 'block block--fail'}>
            <span className="block__name">{t(`dim.${dimension.id}` as UiKey)}</span>
            <span className="block__state">{dimension.passed ? t('score.present') : t('score.missing')}</span>
          </li>
        ))}
      </ul>

      {analysis.issues.length > 0 && (
        <>
          <h3>{t('score.howTo')}</h3>
          <ul className="issues">
            {analysis.issues.map((issue) => (
              <li key={issue.id} className={`issue issue--${issue.severity}`}>
                <span className="issue__severity">{t(`severity.${issue.severity}` as UiKey)}</span> {issueText(issue, t)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
