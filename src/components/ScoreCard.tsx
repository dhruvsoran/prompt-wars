import type { AnalysisResult } from '../../shared/analyzer.js';
import { RadarChart } from './RadarChart.js';

interface ScoreCardProps {
  analysis: AnalysisResult;
  headingId: string;
  title: string;
}

export function ScoreCard({ analysis, headingId, title }: ScoreCardProps) {
  const present = analysis.dimensions.filter((dimension) => dimension.passed).length;

  return (
    <section className="panel" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      <p className="panel__summary">
        <strong className="panel__score">{analysis.overall}/100</strong> {analysis.grade}. {present} of 6 building blocks present,{' '}
        {analysis.wordCount} words.
      </p>

      <div className="score-visual">
        <RadarChart dimensions={analysis.dimensions} />
      </div>

      <ul className="blocks">
        {analysis.dimensions.map((dimension) => (
          <li key={dimension.id} className={dimension.passed ? 'block block--pass' : 'block block--fail'}>
            <span className="block__name">{dimension.label}</span>
            <span className="block__state">{dimension.passed ? 'Present' : 'Missing'}</span>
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
