import { Logo } from './Logo.js';

/** Sticky brand header. */
export function SiteHeader() {
  return (
    <header className="site-header theme-dark">
      <p className="logo">
        <Logo />
        <span className="logo__name">PromptForge</span>
        <span className="logo__by">by Prithv-E</span>
      </p>
      <p className="tagline">
        <span className="tagline__dot" aria-hidden="true" />
        Prompt coach powered by Google Gemini
      </p>
    </header>
  );
}
