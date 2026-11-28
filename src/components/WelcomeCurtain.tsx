import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../hooks/useCountUp.js';

export const WELCOME_KEY = 'promptforge:welcomed';
const OPEN_AFTER_MS = 1300;
const HIDE_AFTER_MS = 2300;

/** Browser storage can throw (private mode, blocked cookies); never let that break the page. */
function alreadyWelcomed(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === '1';
  } catch {
    return true;
  }
}

function rememberWelcome(): void {
  try {
    window.localStorage.setItem(WELCOME_KEY, '1');
  } catch {
    /* ignore */
  }
}

/**
 * One-time curtain with the brand name. It opens by itself after about a
 * second, is decorative (hidden from screen readers) and never blocks focus.
 */
export function WelcomeCurtain() {
  const [visible, setVisible] = useState(() => !alreadyWelcomed());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    rememberWelcome();
    const quick = prefersReducedMotion();
    const openTimer = setTimeout(() => setOpen(true), quick ? 400 : OPEN_AFTER_MS);
    const hideTimer = setTimeout(() => setVisible(false), quick ? 700 : HIDE_AFTER_MS);
    return () => {
      clearTimeout(openTimer);
      clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={open ? 'curtain curtain--open' : 'curtain'} aria-hidden="true" data-testid="welcome-curtain">
      <div className="curtain__panel curtain__panel--left" />
      <div className="curtain__panel curtain__panel--right" />
      <div className="curtain__brand">
        <svg className="curtain__mark" viewBox="0 0 32 32" focusable="false">
          <path d="M4 12h18l6-4v6l-6 2H18l2 8h4v4H8v-4h4l2-8H8a4 4 0 0 1-4-4z" />
        </svg>
        <p className="curtain__name">PromptForge</p>
        <p className="curtain__by">by Prithv-E</p>
        <span className="curtain__line" />
      </div>
    </div>
  );
}
