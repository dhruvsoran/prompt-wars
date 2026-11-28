import { ForgeDemo } from './ForgeDemo.js';

const STEPS = [
  { title: 'Write', text: 'Paste a rough prompt or pick an example.' },
  { title: 'Score', text: 'Watch the score rise as building blocks appear.' },
  { title: 'Forge', text: 'Gemini rewrites it, then test-drives both.' },
] as const;

/** Headline, how-it-works steps and the live preview card. */
export function Hero() {
  return (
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
  );
}
