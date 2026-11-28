/** Placeholder shown while Gemini rewrites the prompt. Purely visual; progress is announced via the status region. */
export function ForgingPanel() {
  return (
    <section className="panel panel--forged forging" aria-labelledby="forging-heading">
      <h2 id="forging-heading">Forging your prompt</h2>
      <p className="panel__summary">Gemini is adding the missing building blocks. This usually takes a few seconds.</p>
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
