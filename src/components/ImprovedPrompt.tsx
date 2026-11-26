import type { ImproveResponse } from '../api.js';

interface ImprovedPromptProps {
  result: ImproveResponse;
  originalScore: number;
  onCopy: () => void;
  onUse: () => void;
}

export function ImprovedPrompt({ result, originalScore, onCopy, onUse }: ImprovedPromptProps) {
  const gain = result.analysis.overall - originalScore;
  return (
    <section className="card" aria-labelledby="improved-heading">
      <h2 id="improved-heading">Improved prompt</h2>
      <p className="muted">
        Rewritten by {result.source === 'gemini' ? 'Google Gemini' : 'the built-in rule engine'}. Score {originalScore} → {result.analysis.overall}
        {gain > 0 ? ` (+${gain})` : ''}.
      </p>
      <pre className="improved" role="region" tabIndex={0} aria-label="Improved prompt text (scrollable)">
        {result.improvedPrompt}
      </pre>
      <div className="actions">
        <button type="button" className="button" onClick={onCopy}>
          Copy prompt
        </button>
        <button type="button" className="button button--secondary" onClick={onUse}>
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
