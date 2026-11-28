/**
 * Parses JSON returned by a model. Even in JSON mode, models sometimes wrap
 * the object in ```json fences or add a sentence around it, so this extracts
 * the outermost {...} before parsing.
 */
export function parseModelJson(text: string | undefined): unknown {
  const raw = (text ?? '').trim();
  const unfenced = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('Model reply did not contain JSON');
    return JSON.parse(unfenced.slice(start, end + 1));
  }
}
