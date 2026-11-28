import { useEffect, useMemo, useState } from 'react';
import { analyzePrompt } from '../../shared/analyzer.js';
import { prefersReducedMotion, useCountUp } from '../hooks/useCountUp.js';

interface Scenario {
  raw: string;
  forged: string;
}

/** Real before/after pairs. Scores are computed by the same analyser the app uses. */
export const DEMO_SCENARIOS: readonly Scenario[] = [
  {
    raw: 'Write something about climate change for my class.',
    forged:
      'You are an experienced science teacher.\nWrite a summary of the 3 main causes of climate change for my class of 14-year-olds.\nKeep it under 150 words and avoid jargon.\nFormat it as a numbered list.\nFor example: "1. Burning fossil fuels releases CO2."',
  },
  {
    raw: 'Write an email to my landlord about the heater.',
    forged:
      'You are a polite, professional tenant.\nWrite an email to my landlord asking for the broken heater to be repaired this week, because nights are below 8°C.\nKeep it under 120 words with a formal tone.\nFormat: subject line, then 3 short paragraphs.\nFor example: "Subject: Heater repair request – Flat 4B"',
  },
  {
    raw: 'Explain recursion.',
    forged:
      'You are a senior engineer who mentors beginner students.\nExplain recursion so that a first-year student can write one.\nUse at most 5 bullet points and no jargon.\nFormat the answer as markdown with one code block.\nFor example: a factorial function in Python.',
  },
];

type Phase = 'typing' | 'forging' | 'forged';

const TYPE_MS = 32;
const FORGING_MS = 1100;
const HOLD_MS = 4200;

function heatClass(score: number): string {
  if (score >= 85) return 'demo-score--white';
  if (score >= 65) return 'demo-score--hot';
  if (score >= 40) return 'demo-score--warm';
  return 'demo-score--cold';
}

/**
 * Hero "live preview": types a rough prompt, heats it, and reveals the forged
 * version with real scores. Pausable (WCAG 2.2.2) and static under reduced motion.
 */
interface ForgeDemoProps {
  /** Controlled pause state; when omitted the card manages its own. */
  paused?: boolean;
  onTogglePause?: () => void;
}

export function ForgeDemo({ paused: controlledPaused, onTogglePause }: ForgeDemoProps = {}) {
  const [ownPaused, setOwnPaused] = useState(() => prefersReducedMotion());
  const paused = controlledPaused ?? ownPaused;
  const togglePause = onTogglePause ?? (() => setOwnPaused((value) => !value));
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(() => (prefersReducedMotion() ? 'forged' : 'typing'));
  const [typed, setTyped] = useState(() => (prefersReducedMotion() ? (DEMO_SCENARIOS[0]?.raw.length ?? 0) : 0));

  const scenario = DEMO_SCENARIOS[index] as Scenario;
  const scores = useMemo(() => ({ raw: analyzePrompt(scenario.raw).overall, forged: analyzePrompt(scenario.forged).overall }), [scenario]);

  useEffect(() => {
    if (paused) return;
    let timer: ReturnType<typeof setTimeout>;
    if (phase === 'typing') {
      timer = typed < scenario.raw.length ? setTimeout(() => setTyped((count) => count + 1), TYPE_MS) : setTimeout(() => setPhase('forging'), 500);
    } else if (phase === 'forging') {
      timer = setTimeout(() => setPhase('forged'), FORGING_MS);
    } else {
      timer = setTimeout(() => {
        setIndex((current) => (current + 1) % DEMO_SCENARIOS.length);
        setTyped(0);
        setPhase('typing');
      }, HOLD_MS);
    }
    return () => clearTimeout(timer);
  }, [paused, phase, typed, scenario]);

  const rawScore = phase === 'typing' ? Math.round((scores.raw * typed) / Math.max(1, scenario.raw.length)) : scores.raw;
  const shownForged = useCountUp(phase === 'forged' ? scores.forged : scores.raw, 900);

  return (
    <figure className="demo" aria-labelledby="demo-caption">
      <div className="demo__bar">
        <span className="demo__live">
          <span className="demo__pulse" aria-hidden="true" />
          Live preview
        </span>
        <button type="button" className="demo__toggle" onClick={togglePause} aria-pressed={paused}>
          {paused ? 'Play preview' : 'Pause preview'}
        </button>
      </div>

      <div className="demo__body" aria-hidden="true">
        <div className="demo__row">
          <span className="demo__label">Rough prompt</span>
          <span className={`demo-score ${heatClass(rawScore)}`}>{rawScore}</span>
        </div>
        <p className="demo__raw">
          {scenario.raw.slice(0, typed)}
          {phase === 'typing' && <span className="demo__caret" />}
        </p>

        <div className={`demo__forge demo__forge--${phase}`}>
          <span />
        </div>

        <div className="demo__row">
          <span className="demo__label">Forged prompt</span>
          <span className={`demo-score ${phase === 'forged' ? heatClass(shownForged) : 'demo-score--idle'}`}>
            {phase === 'forged' ? shownForged : '--'}
          </span>
        </div>
        <pre className={`demo__forged${phase === 'forged' ? ' demo__forged--on' : ''}`}>{scenario.forged}</pre>

        <ol className="demo__dots">
          {DEMO_SCENARIOS.map((item, dot) => (
            <li key={item.raw} className={dot === index ? 'demo__dot demo__dot--on' : 'demo__dot'} />
          ))}
        </ol>
      </div>

      <figcaption id="demo-caption" className="visually-hidden">
        Example: the rough prompt “{scenario.raw}” scores {scores.raw} out of 100. The forged version scores {scores.forged}.
      </figcaption>
    </figure>
  );
}
