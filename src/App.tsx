import { useEffect, useId, useRef } from 'react';
import { analyzePrompt, MAX_PROMPT_LENGTH } from '../shared/analyzer.js';
import { AUTO_LANGUAGE, isMostlyNonLatin, LANGUAGES } from '../shared/languages.js';
import { TARGETS } from '../shared/targets.js';
import { ForgeDemo } from './components/ForgeDemo.js';
import { ForgingPanel } from './components/ForgingPanel.js';
import { HeatGauge } from './components/HeatGauge.js';
import { ImprovedPrompt } from './components/ImprovedPrompt.js';
import { LanguageMarquee } from './components/LanguageMarquee.js';
import { PatternLibrary } from './components/PatternLibrary.js';
import { Pipeline } from './components/Pipeline.js';
import { PromptXray } from './components/PromptXray.js';
import { ScoreCard } from './components/ScoreCard.js';
import { TestDrive } from './components/TestDrive.js';
import { WelcomeCurtain } from './components/WelcomeCurtain.js';
import { WhyPromptForge } from './components/WhyPromptForge.js';
import { prefersReducedMotion } from './hooks/useCountUp.js';
import { useElapsedSeconds } from './hooks/useElapsedSeconds.js';
import { usePromptForge } from './hooks/usePromptForge.js';
import { useScrollReveal } from './hooks/useScrollReveal.js';
import { useTestDrive } from './hooks/useTestDrive.js';
import { useVoiceInput } from './hooks/useVoiceInput.js';

const SAMPLE_PROMPTS = [
  { label: 'Climate change lesson', prompt: 'Write something about climate change for my class.' },
  { label: 'Email to landlord', prompt: 'Write an email to my landlord about the broken heater.' },
  { label: 'Explain recursion', prompt: 'Explain recursion.' },
] as const;

const STEPS = [
  { title: 'Write', text: 'Paste a rough prompt or pick an example.' },
  { title: 'Score', text: 'Watch the score rise as building blocks appear.' },
  { title: 'Forge', text: 'Gemini rewrites it, then test-drives both.' },
] as const;

/** Shown before anything is typed so every building block is visible, unlit. */
const EMPTY_DIMENSIONS = analyzePrompt('').dimensions;

export default function App() {
  const forge = usePromptForge();
  useScrollReveal();
  const ids = { prompt: useId(), hint: useId(), count: useId(), shortcut: useId(), language: useId(), target: useId() };
  const voice = useVoiceInput(forge.appendSpoken, forge.language);
  const forgingSeconds = useElapsedSeconds(forge.isImproving);
  const recordingSeconds = useElapsedSeconds(voice.state === 'recording');
  const nonLatin = isMostlyNonLatin(forge.prompt);
  const testDrive = useTestDrive(forge.improvement ? forge.improvedFrom : '', forge.improvement?.improvedPrompt ?? '', forge.language);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Bring the finished rewrite into view so the before → after jump is seen.
  useEffect(() => {
    if (!forge.improvement) return;
    resultsRef.current?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, [forge.improvement]);

  const showResults = Boolean(forge.analysis || forge.isImproving);

  return (
    <>
      <WelcomeCurtain />
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header theme-dark">
        <p className="logo">
          <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <path d="M4 12h18l6-4v6l-6 2H18l2 8h4v4H8v-4h4l2-8H8a4 4 0 0 1-4-4z" />
          </svg>
          <span className="logo__name">PromptForge</span>
          <span className="logo__by">by Prithv-E</span>
        </p>
        <p className="tagline">
          <span className="tagline__dot" aria-hidden="true" />
          Prompt coach powered by Google Gemini
        </p>
      </header>

      <main id="main" tabIndex={-1}>
        <div className="hero theme-dark">
          <div className="hero__copy">
            <p className="hero__badge">
              <span className="hero__badge-new">New</span>
              Five-stage AI pipeline with a blind judge
            </p>
            <h1 className="hero__title">Raw prompts in. Forged prompts out.</h1>
            <p className="lead">
              PromptForge scores your prompt as you type, shows exactly what is missing, and lets Google Gemini rewrite it. Then it test-drives both
              versions so you can see the better answer for yourself.
            </p>
            <ol className="steps" aria-label="How it works">
              {STEPS.map((step) => (
                <li key={step.title} className="step">
                  <span className="step__title">{step.title}</span>
                  <span className="step__text">{step.text}</span>
                </li>
              ))}
            </ol>
          </div>
          <ForgeDemo />
        </div>

        <LanguageMarquee />

        <form className="workbench" onSubmit={forge.analyze} noValidate aria-busy={forge.isImproving}>
          <div className="workbench__editor">
            <div className="editor-head">
              <label htmlFor={ids.prompt} className="label">
                Your prompt
              </label>
              <div className="editor-tools">
                <label className="language" htmlFor={ids.language}>
                  <span className="language__label">Language</span>
                  <select id={ids.language} className="language__select" value={forge.language} onChange={(event) => forge.setLanguage(event.target.value)}>
                    <option value={AUTO_LANGUAGE}>Same as my prompt</option>
                    {LANGUAGES.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.native === language.name ? language.name : `${language.native} (${language.name})`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="language" htmlFor={ids.target}>
                  <span className="language__label">Optimise for</span>
                  <select id={ids.target} className="language__select" value={forge.target} onChange={(event) => forge.setTarget(event.target.value)}>
                    {TARGETS.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name}
                      </option>
                    ))}
                  </select>
                </label>
                {voice.supported && (
                  <button
                    type="button"
                    className={`mic mic--${voice.state}`}
                    onClick={voice.toggle}
                    disabled={voice.state === 'transcribing'}
                    aria-pressed={voice.state === 'recording'}
                  >
                    <svg className="mic__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12Z" />
                    </svg>
                    {voice.state === 'recording' ? `Stop · ${recordingSeconds}s` : voice.state === 'transcribing' ? 'Transcribing…' : 'Speak'}
                  </button>
                )}
              </div>
            </div>
            {voice.supported && forge.language === AUTO_LANGUAGE && (
              <p className="muted voice-tip">Speaking in another language? Choose it under Language for the most accurate voice typing.</p>
            )}
            {voice.error && (
              <p className="error" role="alert">
                {voice.error}
              </p>
            )}
            <div id={ids.hint} className="samples">
              <span className="muted">Try an example:</span>
              {SAMPLE_PROMPTS.map((sample) => (
                <button key={sample.label} type="button" className="chip" onClick={() => forge.setPrompt(sample.prompt)}>
                  {sample.label}
                </button>
              ))}
            </div>
            <textarea
              id={ids.prompt}
              ref={forge.textareaRef}
              className="textarea"
              value={forge.prompt}
              onChange={(event) => forge.setPrompt(event.target.value)}
              onKeyDown={forge.handleEditorKeyDown}
              maxLength={MAX_PROMPT_LENGTH}
              rows={9}
              placeholder="e.g. Write a product description for my handmade candles"
              aria-describedby={`${ids.hint} ${ids.count} ${ids.shortcut}`}
              aria-invalid={forge.error ? true : undefined}
              aria-keyshortcuts="Control+Enter"
              spellCheck
            />
            <div className="editor-meta">
              <p id={ids.shortcut} className="muted shortcut">
                <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to improve with AI
              </p>
              <p id={ids.count} className="muted count">
                {forge.prompt.length} / {MAX_PROMPT_LENGTH} characters
              </p>
            </div>
            {forge.error && (
              <p className="error" role="alert">
                {forge.error}
              </p>
            )}
            <div className="actions">
              <button type="submit" className="button button--ghost">
                Analyse prompt
              </button>
              <button type="button" className="button button--molten" onClick={forge.improve} disabled={forge.isImproving}>
                {forge.isImproving && <span className="spinner" aria-hidden="true" />}
                {forge.isImproving ? 'Improving…' : 'Improve with AI'}
              </button>
            </div>
          </div>

          <div className="workbench__gauge">
            <h2 className="gauge-title">Prompt strength</h2>
            <HeatGauge score={forge.liveAnalysis?.overall ?? null} grade={forge.liveAnalysis?.grade ?? null} />
            {nonLatin && (
              <p className="gauge-note">Live scoring reads English keywords. Gemini still improves prompts in any language, and scores its English version.</p>
            )}
            <ul className="gauge-legend" aria-label="Building blocks detected while you type">
              {(forge.liveAnalysis?.dimensions ?? EMPTY_DIMENSIONS).map((dimension) => (
                <li key={dimension.id} className={dimension.passed ? 'spark spark--on' : 'spark'}>
                  {dimension.label}
                  <span className="visually-hidden">{dimension.passed ? ' present' : ' missing'}</span>
                </li>
              ))}
            </ul>
          </div>
        </form>

        <p className="visually-hidden" role="status" aria-live="polite">
          {forge.status}
        </p>

        {forge.prompt.trim() && <PromptXray prompt={forge.prompt} />}

        <Pipeline
          analysis={forge.analysis}
          improvement={forge.improvement}
          isImproving={forge.isImproving}
          timings={forge.timings}
          drive={testDrive.drive}
          judge={testDrive.judge}
        />

        {showResults && (
          <div className="results" ref={resultsRef}>
            {forge.analysis && <ScoreCard analysis={forge.analysis} headingId="score-heading" title="Prompt score" />}
            {forge.isImproving && <ForgingPanel seconds={forgingSeconds} />}
            {forge.improvement && forge.analysis && (
              <ImprovedPrompt
                result={forge.improvement}
                originalScore={forge.analysis.overall}
                copied={forge.copied}
                onCopy={forge.copyImproved}
                onUse={forge.editImproved}
              />
            )}
          </div>
        )}

        {forge.improvement && <TestDrive drive={testDrive.drive} judge={testDrive.judge} onRun={testDrive.run} />}

        <WhyPromptForge />

        <PatternLibrary onApply={forge.applyTechnique} />
      </main>

      <footer className="site-footer theme-dark">
        <p>
          <strong>PromptForge by Prithv-E</strong>, built for PromptWars × AI Vibeathon 2026 with Google Gemini. Prompts are processed in memory and
          never stored.
        </p>
      </footer>
    </>
  );
}
