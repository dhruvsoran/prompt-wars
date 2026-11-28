import type { ImproveResponse } from '../api.js';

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
  return (
    <section className="panel panel--forged reveal" aria-labelledby="improved-heading">
      <h2 id="improved-heading">Improved prompt</h2>
      <p className="panel__summary">
        Rewritten by {result.source === 'gemini' ? 'Google Gemini' : 'the built-in rule engine'}.{' '}
        <strong className="gain">
          {originalScore} → {newScore}
          {gain > 0 ? ` (+${gain})` : ''}
        </strong>
      </p>
      {result.notice && <p className="notice">{result.notice} Showing the built-in rewrite instead.</p>}

      <div className="compare" role="group" aria-label={`Score before ${originalScore}, after ${newScore}`}>
        <HeatBar label="Before" score={originalScore} variant="before" />
        <HeatBar label="After" score={newScore} variant="after" />
      </div>

      <pre className="forged" role="region" tabIndex={0} aria-label="Improved prompt text (scrollable)">
        {result.improvedPrompt}
      </pre>
      <div className="actions">
        <button type="button" className={copied ? 'button button--molten button--done' : 'button button--molten'} onClick={onCopy}>
          {copied ? 'Copied ✓' : 'Copy prompt'}
        </button>
        <button type="button" className="button button--ghost" onClick={onUse}>
          Edit this version
        </button>
      </div>
      <h3>Why these changes</h3>
      <ul className="rationale">
        {result.rationale.map((reason, index) => (
          <li key={`${index}-${reason}`}>{reason}</li>
        ))}
      </ul>
    </section>
  );
}
