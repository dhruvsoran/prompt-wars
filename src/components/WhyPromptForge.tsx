const ROWS: { feature: string; chatbot: string; forge: string }[] = [
  { feature: 'Measurable score that is the same every time', chatbot: 'No', forge: 'Yes, live on every keystroke' },
  { feature: 'Shows exactly which words are missing or vague', chatbot: 'No', forge: 'Prompt X-ray' },
  { feature: 'Checks that the rewrite is actually better', chatbot: 'No', forge: 'Quality gate rejects worse rewrites' },
  { feature: 'Real side-by-side answers (A/B test)', chatbot: 'Manual copy-paste', forge: 'One click' },
  { feature: 'Unbiased evidence of improvement', chatbot: 'No', forge: 'Blind, shuffled AI judge' },
  { feature: 'Tuned for ChatGPT, Gemini, Claude or image AI', chatbot: 'Partly', forge: 'Yes' },
  { feature: '12 Indian languages, plus voice input', chatbot: 'Partly', forge: '19 languages, voice in any browser' },
  { feature: 'Teaches prompting as you go', chatbot: 'No', forge: 'Tips, techniques and rationale' },
  { feature: 'Stores your prompts', chatbot: 'Usually', forge: 'Never: processed in memory only' },
];

/** Answers "why not just ask a chatbot?" with a plain feature comparison. */
export function WhyPromptForge() {
  return (
    <section className="why" aria-labelledby="why-heading" data-reveal>
      <h2 id="why-heading">Why not just ask a chatbot to rewrite it?</h2>
      <p className="muted why__lead">
        A chatbot gives you one rewrite and asks you to trust it. PromptForge measures, verifies and proves the improvement.
      </p>
      <div className="why__scroll" role="region" aria-label="Comparison table (scrollable)" tabIndex={0}>
        <table className="why__table">
          <thead>
            <tr>
              <th scope="col">What you need</th>
              <th scope="col">Chatbot rewrite</th>
              <th scope="col">PromptForge</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.feature}>
                <th scope="row">{row.feature}</th>
                <td className="why__no">{row.chatbot}</td>
                <td className="why__yes">{row.forge}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
