import { useEffect, useRef } from 'react';
import { ForgingPanel } from './components/ForgingPanel.js';
import { Hero } from './components/Hero.js';
import { ImprovedPrompt } from './components/ImprovedPrompt.js';
import { LanguageMarquee } from './components/LanguageMarquee.js';
import { PatternLibrary } from './components/PatternLibrary.js';
import { Pipeline } from './components/Pipeline.js';
import { PromptXray } from './components/PromptXray.js';
import { ScoreCard } from './components/ScoreCard.js';
import { SiteHeader } from './components/SiteHeader.js';
import { TestDrive } from './components/TestDrive.js';
import { WelcomeCurtain } from './components/WelcomeCurtain.js';
import { WhyPromptForge } from './components/WhyPromptForge.js';
import { Workbench } from './components/Workbench.js';
import { prefersReducedMotion } from './hooks/useCountUp.js';
import { useElapsedSeconds } from './hooks/useElapsedSeconds.js';
import { usePromptForge } from './hooks/usePromptForge.js';
import { useScrollReveal } from './hooks/useScrollReveal.js';
import { useTestDrive } from './hooks/useTestDrive.js';

/** Page composition: hero, editor, the five-stage pipeline and its results. */
export default function App() {
  const forge = usePromptForge();
  useScrollReveal();
  const forgingSeconds = useElapsedSeconds(forge.isImproving);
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
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        <Hero />

        <LanguageMarquee />

        <Workbench forge={forge} />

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
