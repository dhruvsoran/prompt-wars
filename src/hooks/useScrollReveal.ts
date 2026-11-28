import { useEffect } from 'react';
import { prefersReducedMotion } from './useCountUp.js';

/**
 * Fades sections marked with data-reveal into view as they scroll in.
 * Content stays fully visible when IntersectionObserver is unavailable or
 * reduced motion is preferred, because the hidden state only applies once
 * the "reveal-ready" class is set here.
 */
export function useScrollReveal(): void {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) return;
    const root = document.documentElement;
    root.classList.add('reveal-ready');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    const observeAll = () => document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((element) => observer.observe(element));
    observeAll();
    const mutations = new MutationObserver(observeAll);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
      root.classList.remove('reveal-ready');
    };
  }, []);
}
