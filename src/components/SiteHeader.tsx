/** Sticky brand header. */
export function SiteHeader() {
  return (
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
  );
}
