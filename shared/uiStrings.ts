/**
 * Every piece of interface text, in English. The site is translated by
 * sending this dictionary to Gemini once per language (then cached).
 * Placeholders such as {count} must survive translation unchanged.
 */
export const UI_STRINGS = {
  'header.tagline': 'Prompt coach powered by Google Gemini',
  'header.siteLanguage': 'Site language',
  'header.translating': 'Translating the site…',
  'header.translateFailed': 'Could not translate the site right now, so it is shown in English.',

  'hero.new': 'New',
  'hero.badge': 'Five-stage AI pipeline with a blind judge',
  'hero.title': 'Raw prompts in. Forged prompts out.',
  'hero.lead':
    'PromptForge scores your prompt as you type, shows exactly what is missing, and lets Google Gemini rewrite it. Then it test-drives both versions so you can see the better answer for yourself.',
  'hero.howItWorks': 'How it works',
  'step.write.title': 'Write',
  'step.write.text': 'Paste a rough prompt or pick an example.',
  'step.score.title': 'Score',
  'step.score.text': 'Watch the score rise as building blocks appear.',
  'step.forge.title': 'Forge',
  'step.forge.text': 'Gemini rewrites it, then test-drives both.',

  'demo.live': 'Live preview',
  'demo.pause': 'Pause preview',
  'demo.play': 'Play preview',
  'demo.rough': 'Rough prompt',
  'demo.forged': 'Forged prompt',

  'marquee.title': 'Type or speak in {count} languages',

  'editor.label': 'Your prompt',
  'editor.language': 'Language',
  'editor.sameAsPrompt': 'Same as my prompt',
  'editor.optimiseFor': 'Optimise for',
  'editor.speak': 'Speak',
  'editor.stop': 'Stop',
  'editor.transcribing': 'Transcribing…',
  'editor.voiceTip': 'Speaking in another language? Choose it under Language for the most accurate voice typing.',
  'editor.tryExample': 'Try an example:',
  'editor.placeholder': 'e.g. Write a product description for my handmade candles',
  'editor.shortcut': 'to improve with AI',
  'editor.characters': '{count} / {max} characters',
  'editor.analyse': 'Analyse prompt',
  'editor.improve': 'Improve with AI',
  'editor.improving': 'Improving…',
  'sample.climate.label': 'Climate change lesson',
  'sample.climate.prompt': 'Write something about climate change for my class.',
  'sample.landlord.label': 'Email to landlord',
  'sample.landlord.prompt': 'Write an email to my landlord about the broken heater.',
  'sample.recursion.label': 'Explain recursion',
  'sample.recursion.prompt': 'Explain recursion.',

  'target.general': 'Any AI chatbot',
  'target.chatgpt': 'ChatGPT',
  'target.gemini': 'Google Gemini',
  'target.claude': 'Claude',
  'target.image': 'Image AI (Midjourney, DALL·E, Imagen)',

  'gauge.title': 'Prompt strength',
  'gauge.note': 'Live scoring reads English keywords. Gemini still improves prompts in any language, and scores its English version.',
  'gauge.legend': 'Building blocks detected while you type',
  'gauge.present': 'present',
  'gauge.missing': 'missing',
  'heat.Weak': 'Raw',
  'heat.Fair': 'Taking shape',
  'heat.Good': 'Strong',
  'heat.Excellent': 'Forged',
  'heat.waiting': 'Waiting for a prompt',
  'heat.low': 'Weak',
  'heat.high': 'Excellent',

  'dim.role': 'Role / persona',
  'dim.task': 'Clear task',
  'dim.context': 'Context & audience',
  'dim.constraints': 'Constraints',
  'dim.format': 'Output format',
  'dim.examples': 'Examples',
  'tip.role': 'Tell the model who to be, e.g. "You are a senior data analyst".',
  'tip.task': 'Start with one specific action verb: write, summarise, compare, classify…',
  'tip.context': 'Add background: who is it for, why it matters, what is already known.',
  'tip.constraints': 'Set limits: length, tone, what to avoid, what must be included.',
  'tip.format': 'Say exactly how the answer should look: JSON, table, bullet list, headings…',
  'tip.examples': 'Show one input → output example so the model can copy the pattern.',

  'xray.title': 'Prompt X-ray',
  'xray.desc': 'Every word the coach reacts to, highlighted by type as you type.',
  'xray.signals': 'Signals found',
  'kind.role': 'Role',
  'kind.task': 'Task',
  'kind.context': 'Context',
  'kind.constraints': 'Constraint',
  'kind.format': 'Format',
  'kind.examples': 'Example',
  'kind.vague': 'Vague',

  'pipeline.title': 'Forge pipeline',
  'pipeline.desc': 'Not one guess: every rewrite is measured, verified, test-driven and blindly judged.',
  'pipeline.complete': '{done} of 5 stages complete.',
  'pipeline.status': 'Status: {status}.',
  'status.idle': 'waiting',
  'status.running': 'running',
  'status.done': 'done',
  'status.error': 'needs attention',
  'stage.analyse.title': 'Analyse',
  'stage.analyse.what': 'Scores 6 building blocks, locally',
  'stage.analyse.idle': 'Type a prompt',
  'stage.rewrite.title': 'Rewrite',
  'stage.rewrite.what': 'Gemini rewrites in your language',
  'stage.rewrite.idle': 'Improve with AI',
  'stage.rewrite.running': 'Gemini is working…',
  'stage.rewrite.gemini': 'Gemini',
  'stage.rewrite.rules': 'Built-in coach',
  'stage.verify.title': 'Verify',
  'stage.verify.what': 'Quality gate re-scores the rewrite',
  'stage.verify.idle': 'Must beat the original',
  'stage.verify.passed': 'passed',
  'stage.verify.replaced': 'replaced',
  'stage.drive.title': 'Test drive',
  'stage.drive.what': 'Runs both prompts on Gemini',
  'stage.drive.idle': 'A/B real answers',
  'stage.drive.running': 'Asking Gemini…',
  'stage.drive.error': 'Failed, retry below',
  'stage.drive.done': '2 answers',
  'stage.judge.title': 'Blind judge',
  'stage.judge.what': 'Scores answers without knowing which is which',
  'stage.judge.idle': 'Shuffled, unbiased',
  'stage.judge.running': 'Judging…',
  'stage.judge.error': 'Unavailable',
  'stage.judge.tie': 'Tie',
  'stage.judge.improvedWins': 'Improved wins',
  'stage.judge.originalWins': 'Original wins',

  'score.title': 'Prompt score',
  'score.summary': '{grade}. {present} of 6 building blocks present, {words} words.',
  'score.present': 'Present',
  'score.missing': 'Missing',
  'score.howTo': 'How to improve it',
  'score.radar': 'Radar chart of building-block scores: {summary}',
  'grade.Weak': 'Weak',
  'grade.Fair': 'Fair',
  'grade.Good': 'Good',
  'grade.Excellent': 'Excellent',
  'severity.high': 'High priority:',
  'severity.medium': 'Medium priority:',
  'severity.low': 'Low priority:',
  'issue.empty': 'The prompt is empty.',
  'issue.tooShort': 'The prompt is very short, so the model has to guess most details.',

  'forging.title': 'Forging your prompt',
  'forging.desc': 'Gemini is adding the missing building blocks.',
  'forging.slow': 'Almost there. If Gemini is slow, the built-in coach takes over automatically.',

  'improved.title': 'Improved prompt',
  'improved.byGemini': 'Rewritten by Google Gemini.',
  'improved.byRules': 'Rewritten by the built-in rule engine.',
  'improved.fallback': 'Showing the built-in rewrite instead.',
  'improved.before': 'Before',
  'improved.after': 'After',
  'improved.compare': 'Score before {before}, after {after}',
  'improved.text': 'Improved prompt text (scrollable)',
  'improved.copy': 'Copy prompt',
  'improved.copied': 'Copied ✓',
  'improved.edit': 'Edit this version',
  'improved.useNow': 'Use it now:',
  'improved.openChatgpt': 'Open in ChatGPT',
  'improved.openClaude': 'Open in Claude',
  'improved.openGemini': 'Copy & open Gemini',
  'improved.newTab': '(opens in a new tab)',
  'improved.why': 'Why these changes',

  'drive.title': 'Test drive',
  'drive.desc': 'Send both prompts to Gemini, compare the answers, and let a blind judge score them.',
  'drive.run': 'Test drive both prompts',
  'drive.running': 'Running both prompts…',
  'drive.again': 'Run again',
  'drive.wait': 'Waiting for Gemini… {seconds}s',
  'drive.originalAnswer': 'Answer to your original prompt',
  'drive.improvedAnswer': 'Answer to the improved prompt',
  'drive.originalRegion': 'Answer to the original prompt (scrollable)',
  'drive.improvedRegion': 'Answer to the improved prompt (scrollable)',
  'judge.wait': 'The blind judge is scoring both answers… {seconds}s',
  'judge.unavailable': 'Judge unavailable:',
  'verdict.title': 'Blind judge: {headline}',
  'verdict.improvedWins': 'The improved prompt wins',
  'verdict.originalWins': 'The original prompt wins',
  'verdict.tie': 'It’s a tie',
  'verdict.improved': 'Improved',
  'verdict.original': 'Original',
  'verdict.adviceOriginal':
    'Your original prompt already worked well for this task, so keep it. Or choose “Edit this version” and remove any limits that held the answer back.',
  'verdict.adviceTie': 'Both prompts work equally well here, so use whichever you prefer.',
  'verdict.caption': 'Judge ratings out of 10',
  'verdict.criterion': 'Criterion',
  'verdict.relevance': 'Relevance',
  'verdict.specificity': 'Specificity',
  'verdict.structure': 'Structure',
  'verdict.usefulness': 'Usefulness',
  'verdict.note': 'The judge saw the two answers in a shuffled order without knowing which prompt produced which.',

  'why.title': 'Why not just ask a chatbot to rewrite it?',
  'why.lead': 'A chatbot gives you one rewrite and asks you to trust it. PromptForge measures, verifies and proves the improvement.',
  'why.region': 'Comparison table (scrollable)',
  'why.need': 'What you need',
  'why.chatbot': 'Chatbot rewrite',
  'why.r1.feature': 'Measurable score that is the same every time',
  'why.r1.chatbot': 'No',
  'why.r1.forge': 'Yes, live on every keystroke',
  'why.r2.feature': 'Shows exactly which words are missing or vague',
  'why.r2.chatbot': 'No',
  'why.r2.forge': 'Prompt X-ray',
  'why.r3.feature': 'Checks that the rewrite is actually better',
  'why.r3.chatbot': 'No',
  'why.r3.forge': 'Quality gate rejects worse rewrites',
  'why.r4.feature': 'Real side-by-side answers (A/B test)',
  'why.r4.chatbot': 'Manual copy-paste',
  'why.r4.forge': 'One click',
  'why.r5.feature': 'Unbiased evidence of improvement',
  'why.r5.chatbot': 'No',
  'why.r5.forge': 'Blind, shuffled AI judge',
  'why.r6.feature': 'Tuned for ChatGPT, Gemini, Claude or image AI',
  'why.r6.chatbot': 'Partly',
  'why.r6.forge': 'Yes',
  'why.r7.feature': '12 Indian languages, plus voice input',
  'why.r7.chatbot': 'Partly',
  'why.r7.forge': '19 languages, voice in any browser',
  'why.r8.feature': 'Teaches prompting as you go',
  'why.r8.chatbot': 'No',
  'why.r8.forge': 'Tips, techniques and rationale',
  'why.r9.feature': 'Stores your prompts',
  'why.r9.chatbot': 'Usually',
  'why.r9.forge': 'Never: processed in memory only',

  'techniques.title': 'Prompt techniques',
  'techniques.desc': 'Six proven techniques. Applying one wraps the prompt that is in the editor.',
  'techniques.apply': 'Apply',
  'techniques.applyLabel': 'Apply {name} pattern',
  'pattern.persona.name': 'Persona',
  'pattern.persona.description': 'Give the model an expert identity to raise answer quality.',
  'pattern.chain-of-thought.name': 'Step-by-step reasoning',
  'pattern.chain-of-thought.description': 'Ask the model to reason before answering. Best for logic and maths.',
  'pattern.few-shot.name': 'Few-shot examples',
  'pattern.few-shot.description': 'Show input → output pairs so the model copies the pattern.',
  'pattern.structured-output.name': 'Structured JSON output',
  'pattern.structured-output.description': 'Get machine-readable answers you can use in code.',
  'pattern.clarify-first.name': 'Ask clarifying questions',
  'pattern.clarify-first.description': 'Let the model ask what it needs before it answers.',
  'pattern.self-critique.name': 'Self-critique',
  'pattern.self-critique.description': 'Have the model review and improve its own draft.',

  'footer.text': 'built for PromptWars × AI Vibeathon 2026 with Google Gemini. Prompts are processed in memory and never stored.',
} as const;

export type UiKey = keyof typeof UI_STRINGS;
export type UiDictionary = Record<UiKey, string>;

/** Bump when strings change so cached translations are refreshed. */
export const UI_STRINGS_VERSION = '1';

/** Replaces {name} placeholders with values. */
export function formatText(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

/** Placeholder names used in a string, sorted, for checking translations. */
export function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort();
}

/**
 * Keeps a translated value only if it is a non-empty string with exactly the
 * same placeholders as the English; otherwise falls back to English.
 */
export function mergeTranslation(translated: Record<string, unknown>): UiDictionary {
  const result = { ...UI_STRINGS } as UiDictionary;
  for (const key of Object.keys(UI_STRINGS) as UiKey[]) {
    const value = translated[key];
    if (typeof value === 'string' && value.trim() && placeholdersOf(value).join() === placeholdersOf(UI_STRINGS[key]).join()) {
      result[key] = value.trim();
    }
  }
  return result;
}
