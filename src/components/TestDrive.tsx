import type { Verdict } from '../api.js';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds.js';
import type { DriveState, JudgeState } from '../hooks/useTestDrive.js';
import { markdownToPlainText } from '../plainText.js';

interface TestDriveProps {
  drive: DriveState;
  judge: JudgeState;
  onRun: () => void;
}

const CRITERIA: { key: keyof Verdict['ratings']['original']; label: string }[] = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'specificity', label: 'Specificity' },
  { key: 'structure', label: 'Structure' },
  { key: 'usefulness', label: 'Usefulness' },
];

function VerdictCard({ verdict }: { verdict: Verdict }) {
  const headline = verdict.winner === 'tie' ? 'It’s a tie' : verdict.winner === 'improved' ? 'The improved prompt wins' : 'The original prompt wins';
  return (
    <div className={`verdict verdict--${verdict.winner} reveal`}>
      <div className="verdict__head">
        <p className="verdict__title">
          <span className="verdict__badge" aria-hidden="true">
            ⚖
          </span>
          Blind judge: {headline}
        </p>
        <p className="verdict__scores">
          <span className={verdict.winner === 'improved' ? 'verdict__score verdict__score--win' : 'verdict__score'}>
            Improved {verdict.scores.improved}
          </span>
          <span className={verdict.winner === 'original' ? 'verdict__score verdict__score--win' : 'verdict__score'}>
            Original {verdict.scores.original}
          </span>
        </p>
      </div>
      <p className="verdict__reason">{verdict.reason}</p>
      {verdict.winner !== 'improved' && (
        <p className="verdict__advice">
          {verdict.winner === 'original'
            ? 'Your original prompt already worked well for this task, so keep it. Or choose “Edit this version” and remove any limits that held the answer back.'
            : 'Both prompts work equally well here, so use whichever you prefer.'}
        </p>
      )}
      <table className="verdict__table">
        <caption className="visually-hidden">Judge ratings out of 10</caption>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col">Original</th>
            <th scope="col">Improved</th>
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map(({ key, label }) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              <td>{verdict.ratings.original[key]}/10</td>
              <td>{verdict.ratings.improved[key]}/10</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted verdict__note">The judge saw the two answers in a shuffled order without knowing which prompt produced which.</p>
    </div>
  );
}

/** Pipeline stages 4 and 5: side-by-side answers and the blind judge's verdict. */
export function TestDrive({ drive, judge, onRun }: TestDriveProps) {
  const isLoading = drive.phase === 'running';
  const seconds = useElapsedSeconds(isLoading || judge.phase === 'running');
  const answers = drive.answers;

  return (
    <section className="drive reveal" aria-labelledby="drive-heading" aria-busy={isLoading || judge.phase === 'running'}>
      <div className="drive__head">
        <div>
          <h2 id="drive-heading">Test drive</h2>
          <p className="muted">Send both prompts to Gemini, compare the answers, and let a blind judge score them.</p>
        </div>
        <button type="button" className="button button--molten" onClick={onRun} disabled={isLoading || judge.phase === 'running'}>
          {isLoading && <span className="spinner" aria-hidden="true" />}
          {isLoading ? 'Running both prompts…' : drive.phase === 'done' ? 'Run again' : 'Test drive both prompts'}
        </button>
      </div>

      {drive.phase === 'error' && (
        <p className="error" role="alert">
          {drive.error}
        </p>
      )}

      {isLoading && <p className="muted drive__wait">Waiting for Gemini… {seconds}s</p>}

      {(isLoading || drive.phase === 'done') && (
        <div className="drive__grid">
          <article className="answer answer--before" aria-labelledby="answer-before">
            <h3 id="answer-before">Answer to your original prompt</h3>
            {answers ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label="Answer to the original prompt (scrollable)">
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
            <h3 id="answer-after">Answer to the improved prompt</h3>
            {answers ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label="Answer to the improved prompt (scrollable)">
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

      {judge.phase === 'running' && <p className="muted drive__wait">The blind judge is scoring both answers… {seconds}s</p>}
      {judge.phase === 'error' && <p className="notice">Judge unavailable: {judge.error}</p>}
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
