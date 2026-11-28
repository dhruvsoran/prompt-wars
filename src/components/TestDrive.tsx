import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, requestComparison, type CompareResponse } from '../api.js';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds.js';
import { markdownToPlainText } from '../plainText.js';

interface TestDriveProps {
  original: string;
  improved: string;
  language?: string;
}

type State = { phase: 'idle' } | { phase: 'loading' } | { phase: 'done'; answers: CompareResponse } | { phase: 'error'; message: string };

/** Runs the original and improved prompts through Gemini and shows both answers side by side. */
export function TestDrive({ original, improved, language = 'auto' }: TestDriveProps) {
  const [state, setState] = useState<State>({ phase: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ phase: 'loading' });
    try {
      const answers = await requestComparison(original, improved, language, controller.signal);
      setState({ phase: 'done', answers });
    } catch (caught) {
      if (controller.signal.aborted) return;
      setState({ phase: 'error', message: caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.' });
    }
  }, [original, improved, language]);

  const isLoading = state.phase === 'loading';
  const seconds = useElapsedSeconds(isLoading);

  return (
    <section className="drive reveal" aria-labelledby="drive-heading" aria-busy={isLoading}>
      <div className="drive__head">
        <div>
          <h2 id="drive-heading">Test drive</h2>
          <p className="muted">Send both prompts to Gemini and compare the answers you actually get.</p>
        </div>
        <button type="button" className="button button--molten" onClick={run} disabled={isLoading}>
          {isLoading && <span className="spinner" aria-hidden="true" />}
          {isLoading ? 'Running both prompts…' : state.phase === 'done' ? 'Run again' : 'Test drive both prompts'}
        </button>
      </div>

      {state.phase === 'error' && (
        <p className="error" role="alert">
          {state.message}
        </p>
      )}

      {isLoading && <p className="muted drive__wait">Waiting for Gemini… {seconds}s</p>}

      {(isLoading || state.phase === 'done') && (
        <div className="drive__grid">
          <article className="answer answer--before" aria-labelledby="answer-before">
            <h3 id="answer-before">Answer to your original prompt</h3>
            {state.phase === 'done' ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label="Answer to the original prompt (scrollable)">
                {markdownToPlainText(state.answers.original)}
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
            {state.phase === 'done' ? (
              <div className="answer__text" role="region" tabIndex={0} aria-label="Answer to the improved prompt (scrollable)">
                {markdownToPlainText(state.answers.improved)}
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
      <p className="visually-hidden" role="status" aria-live="polite">
        {state.phase === 'loading' ? 'Running both prompts through Gemini…' : state.phase === 'done' ? 'Both answers are ready.' : ''}
      </p>
    </section>
  );
}
