import { PROMPT_PATTERNS } from '../../shared/patterns.js';

interface PatternLibraryProps {
  onApply: (patternId: string) => void;
}

export function PatternLibrary({ onApply }: PatternLibraryProps) {
  return (
    <section className="techniques" aria-labelledby="patterns-heading" data-reveal>
      <h2 id="patterns-heading">Prompt techniques</h2>
      <p className="muted">Six proven techniques. Applying one wraps the prompt that is in the editor.</p>
      <ul className="technique-list">
        {PROMPT_PATTERNS.map((pattern) => (
          <li key={pattern.id} className="technique">
            <h3 className="technique__name">{pattern.name}</h3>
            <p className="technique__description">{pattern.description}</p>
            <button
              type="button"
              className="button button--ghost button--small"
              onClick={() => onApply(pattern.id)}
              aria-label={`Apply ${pattern.name} pattern`}
            >
              Apply
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
