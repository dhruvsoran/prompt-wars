/** Placeholder shown while Gemini rewrites the prompt. Progress is also announced via the status region. */
export function ForgingPanel({ seconds = 0 }: { seconds?: number }) {
  return (
    <section className="panel panel--forged forging" aria-labelledby="forging-heading">
      <h2 id="forging-heading">Forging your prompt</h2>
      <p className="panel__summary">
        Gemini is adding the missing building blocks. <span className="elapsed">{seconds}s</span>
        {seconds >= 6 && <span> Almost there. If Gemini is slow, the built-in coach takes over automatically.</span>}
      </p>
      <div className="forging__bar" aria-hidden="true" />
      <div className="forging__lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}
