import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../hooks/useCountUp.js';

interface RotatingWordProps {
  words: readonly string[];
  paused?: boolean;
  intervalMs?: number;
}

/**
 * Cycles through words with a slide-up animation. Every word is stacked in
 * the same grid cell so the line never jumps in width. Purely visual: the
 * heading keeps a fixed accessible name, and motion stops when paused or
 * when reduced motion is preferred.
 */
export function RotatingWord({ words, paused = false, intervalMs = 2200 }: RotatingWordProps) {
  const [index, setIndex] = useState(0);
  const still = paused || prefersReducedMotion();

  useEffect(() => {
    if (still || words.length < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % words.length), intervalMs);
    return () => clearInterval(timer);
  }, [still, words.length, intervalMs]);

  return (
    <span className="rotator" aria-hidden="true">
      {words.map((word, position) => (
        <span key={word} className={position === index ? 'rotator__word rotator__word--on' : 'rotator__word'}>
          {word}
        </span>
      ))}
    </span>
  );
}
