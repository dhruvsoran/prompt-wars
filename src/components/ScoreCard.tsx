import type { AnalysisResult } from '../../shared/analyzer.js';

interface ScoreCardProps {
  analysis: AnalysisResult;
  headingId: string;
  title: string;
}

const GRADE_CLASS: Record<AnalysisResult['grade'], string> = {
  Excellent: 'grade grade--excellent',
  Good: 'grade grade--good',
  Fair: 'grade grade--fair',
  Weak: 'grade grade--weak',
};

export function ScoreCard({ analysis, headingId, title }: ScoreCardProps) {
  return (
    <section className="card" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      <p className="score">
        <span className="score__value">{analysis.overall}</span>
        <span className="score__max">/100</span>
        <span className={GRADE_CLASS[analysis.grade]}>{analysis.grade}</span>
      </p>
      <meter className="meter" min={0} max={100} low={40} high={65} optimum={100} value={analysis.overall} aria-label={`Overall prompt score ${analysis.overall} out of 100`} />
      <p className="muted">{analysis.wordCount} words</p>

      <h3>Breakdown</h3>
      <ul className="dimensions">
        {analysis.dimensions.map((dimension) => (
          <li key={dimension.id} className="dimension">
            <span className="dimension__label">
              <span aria-hidden="true" className={dimension.passed ? 'dot dot--pass' : 'dot dot--fail'} />
              {dimension.label}
              <span className="visually-hidden">{dimension.passed ? ' (present)' : ' (missing)'}</span>
            </span>
            <span className="dimension__score">{dimension.score}</span>
          </li>
        ))}
      </ul>

      {analysis.issues.length > 0 && (
        <>
          <h3>How to improve it</h3>
          <ul className="issues">
            {analysis.issues.map((issue) => (
              <li key={issue.id} className={`issue issue--${issue.severity}`}>
                <span className="issue__severity">{issue.severity} priority:</span> {issue.message}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
