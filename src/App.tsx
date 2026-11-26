import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { analyzePrompt, MAX_PROMPT_LENGTH, type AnalysisResult } from '../shared/analyzer.js';
import { applyPattern } from '../shared/patterns.js';
import { ApiError, requestImprovement, type ImproveResponse } from './api.js';
import { HeatGauge } from './components/HeatGauge.js';
import { ImprovedPrompt } from './components/ImprovedPrompt.js';
import { PatternLibrary } from './components/PatternLibrary.js';
import { ScoreCard } from './components/ScoreCard.js';

const SAMPLE_PROMPTS = [
  { label: 'Climate change lesson', prompt: 'Write something about climate change for my class.' },
  { label: 'Email to landlord', prompt: 'Write an email to my landlord about the broken heater.' },
  { label: 'Explain recursion', prompt: 'Explain recursion.' },
] as const;

/** Shown before anything is typed so every building block is visible, unlit. */
const EMPTY_DIMENSIONS = analyzePrompt('').dimensions;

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
  const deferredPrompt = useDeferredValue(trimmed);
  const liveAnalysis = useMemo(() => (deferredPrompt ? analyzePrompt(deferredPrompt) : null), [deferredPrompt]);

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
          <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <path d="M4 12h18l6-4v6l-6 2H18l2 8h4v4H8v-4h4l2-8H8a4 4 0 0 1-4-4z" />
          </svg>
          PromptForge
        </p>
        <p className="tagline">Prompt coach powered by Google Gemini</p>
      </header>

      <main id="main" tabIndex={-1}>
        <div className="hero">
          <h1>Raw prompts in. Forged prompts out.</h1>
          <p className="lead">
            Paste a prompt and watch it heat up as you add a role, a clear task, context, constraints, an output format and an example. Then let Gemini
            hammer it into shape.
          </p>
        </div>

        <form className="workbench" onSubmit={handleAnalyze} noValidate aria-busy={isImproving}>
          <div className="workbench__editor">
            <label htmlFor={ids.prompt} className="label">
              Your prompt
            </label>
            <div id={ids.hint} className="samples">
              <span className="muted">Try an example:</span>
              {SAMPLE_PROMPTS.map((sample) => (
                <button key={sample.label} type="button" className="chip" onClick={() => setPrompt(sample.prompt)}>
                  {sample.label}
                </button>
              ))}
            </div>
            <textarea
              id={ids.prompt}
              ref={textareaRef}
              className="textarea"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={MAX_PROMPT_LENGTH}
              rows={9}
              placeholder="e.g. Write a product description for my handmade candles"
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
              <button type="submit" className="button button--ghost">
                Analyse prompt
              </button>
              <button type="button" className="button button--molten" onClick={handleImprove} disabled={isImproving}>
                {isImproving ? 'Improving…' : 'Improve with AI'}
              </button>
            </div>
          </div>

          <div className="workbench__gauge">
            <h2 className="gauge-title">Prompt heat</h2>
            <HeatGauge score={liveAnalysis?.overall ?? null} grade={liveAnalysis?.grade ?? null} />
            <ul className="gauge-legend" aria-label="Building blocks detected while you type">
              {(liveAnalysis?.dimensions ?? EMPTY_DIMENSIONS).map((dimension) => (
                <li key={dimension.id} className={dimension.passed ? 'spark spark--on' : 'spark'}>
                  {dimension.label}
                  <span className="visually-hidden">{dimension.passed ? ' present' : ' missing'}</span>
                </li>
              ))}
            </ul>
          </div>
        </form>

        <p className="visually-hidden" role="status" aria-live="polite">
          {status}
        </p>

        {(analysis || improvement) && (
          <div className="results">
            {analysis && <ScoreCard analysis={analysis} headingId="score-heading" title="Prompt score" />}
            {improvement && analysis && (
              <ImprovedPrompt result={improvement} originalScore={analysis.overall} onCopy={handleCopy} onUse={handleUseImproved} />
            )}
          </div>
        )}

        <PatternLibrary onApply={handleApplyPattern} />
      </main>

      <footer className="site-footer">
        <p>Built for PromptWars with Google Gemini. Prompts are processed in memory and never stored.</p>
      </footer>
    </>
  );
}
