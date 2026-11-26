import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { analyzePrompt, MAX_PROMPT_LENGTH, type AnalysisResult } from '../shared/analyzer.js';
import { applyPattern } from '../shared/patterns.js';
import { ApiError, requestImprovement, type ImproveResponse } from './api.js';
import { ImprovedPrompt } from './components/ImprovedPrompt.js';
import { PatternLibrary } from './components/PatternLibrary.js';
import { ScoreCard } from './components/ScoreCard.js';

const SAMPLE_PROMPT = 'Write something about climate change for my class.';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [improvement, setImprovement] = useState<ImproveResponse | null>(null);
  const [isImproving, setIsImproving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const ids = { prompt: useId(), hint: useId(), count: useId() };

  useEffect(() => () => abortRef.current?.abort(), []);

  const trimmed = prompt.trim();

  const handleAnalyze = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!trimmed) {
        setError('Type or paste a prompt first.');
        textareaRef.current?.focus();
        return;
      }
      setError('');
      const result = analyzePrompt(trimmed);
      setAnalysis(result);
      setImprovement(null);
      setStatus(`Analysis complete. Score ${result.overall} out of 100, rated ${result.grade}.`);
    },
    [trimmed],
  );

  const handleImprove = useCallback(async () => {
    if (!trimmed) {
      setError('Type or paste a prompt first.');
      textareaRef.current?.focus();
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setIsImproving(true);
    setStatus('Improving your prompt…');
    setAnalysis(analyzePrompt(trimmed));
    try {
      const result = await requestImprovement(trimmed, controller.signal);
      setImprovement(result);
      setStatus(`Improved prompt ready. New score ${result.analysis.overall} out of 100.`);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.');
      setStatus('');
    } finally {
      if (abortRef.current === controller) setIsImproving(false);
    }
  }, [trimmed]);

  const handleApplyPattern = useCallback(
    (patternId: string) => {
      const next = applyPattern(patternId, prompt);
      setPrompt(next);
      setAnalysis(analyzePrompt(next));
      setImprovement(null);
      setStatus('Pattern applied. Your prompt was updated and re-scored.');
      textareaRef.current?.focus();
    },
    [prompt],
  );

  const handleCopy = useCallback(async () => {
    if (!improvement) return;
    try {
      await navigator.clipboard.writeText(improvement.improvedPrompt);
      setStatus('Improved prompt copied to clipboard.');
    } catch {
      setStatus('Copy failed. Select the text and copy it manually.');
    }
  }, [improvement]);

  const handleUseImproved = useCallback(() => {
    if (!improvement) return;
    setPrompt(improvement.improvedPrompt);
    setAnalysis(improvement.analysis);
    setImprovement(null);
    setStatus('Improved prompt moved into the editor.');
    textareaRef.current?.focus();
  }, [improvement]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <p className="logo">
          <span aria-hidden="true">⚒ </span>PromptForge
        </p>
        <p className="tagline">Your AI prompt coach, powered by Google Gemini</p>
      </header>

      <main id="main" tabIndex={-1}>
        <h1>Turn a rough prompt into a great one</h1>
        <p className="lead">
          Paste any prompt. PromptForge scores it on the six building blocks of effective prompting, explains what is missing, and rewrites it with AI.
        </p>

        <form className="card" onSubmit={handleAnalyze} noValidate aria-busy={isImproving}>
          <label htmlFor={ids.prompt} className="label">
            Your prompt
          </label>
          <p id={ids.hint} className="muted">
            Example: “{SAMPLE_PROMPT}”{' '}
            <button type="button" className="link-button" onClick={() => setPrompt(SAMPLE_PROMPT)}>
              Use example
            </button>
          </p>
          <textarea
            id={ids.prompt}
            ref={textareaRef}
            className="textarea"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            maxLength={MAX_PROMPT_LENGTH}
            rows={8}
            aria-describedby={`${ids.hint} ${ids.count}`}
            aria-invalid={error ? true : undefined}
            spellCheck
          />
          <p id={ids.count} className="muted count">
            {prompt.length} / {MAX_PROMPT_LENGTH} characters
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button type="submit" className="button">
              Analyse prompt
            </button>
            <button type="button" className="button button--accent" onClick={handleImprove} disabled={isImproving}>
              {isImproving ? 'Improving…' : 'Improve with AI'}
            </button>
          </div>
        </form>

        <p className="visually-hidden" role="status" aria-live="polite">
          {status}
        </p>

        <div className="grid">
          {analysis && <ScoreCard analysis={analysis} headingId="score-heading" title="Prompt score" />}
          {improvement && analysis && (
            <ImprovedPrompt result={improvement} originalScore={analysis.overall} onCopy={handleCopy} onUse={handleUseImproved} />
          )}
        </div>

        <PatternLibrary onApply={handleApplyPattern} />
      </main>

      <footer className="site-footer">
        <p>Built for PromptWars. Your prompts are processed in memory and never stored.</p>
      </footer>
    </>
  );
}
