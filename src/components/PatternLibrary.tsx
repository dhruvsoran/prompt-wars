import { PROMPT_PATTERNS } from '../../shared/patterns.js';

interface PatternLibraryProps {
  onApply: (patternId: string) => void;
}

export function PatternLibrary({ onApply }: PatternLibraryProps) {
  return (
    <section className="card" aria-labelledby="patterns-heading">
      <h2 id="patterns-heading">Prompt pattern library</h2>
      <p className="muted">Proven techniques. Applying one wraps your current prompt.</p>
      <ul className="patterns">
        {PROMPT_PATTERNS.map((pattern) => (
          <li key={pattern.id} className="pattern">
            <div>
              <h3 className="pattern__name">{pattern.name}</h3>
              <p className="pattern__description">{pattern.description}</p>
            </div>
            <button type="button" className="button button--secondary" onClick={() => onApply(pattern.id)} aria-label={`Apply ${pattern.name} pattern`}>
              Apply
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
