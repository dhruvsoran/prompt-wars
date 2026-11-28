/** AI tools a rewrite can be tuned for. Each has its own prompting conventions. */
export interface Target {
  id: string;
  name: string;
  /** Extra guidance added to the rewrite instruction. */
  guidance: string;
}

export const DEFAULT_TARGET = 'general';

export const TARGETS: readonly Target[] = [
  { id: 'general', name: 'Any AI chatbot', guidance: 'The prompt should work well with any modern AI chatbot.' },
  { id: 'chatgpt', name: 'ChatGPT', guidance: 'Tune it for ChatGPT: clear role, task, numbered requirements and an explicit output format.' },
  { id: 'gemini', name: 'Google Gemini', guidance: 'Tune it for Google Gemini: direct instructions, clear context and an explicit response format.' },
  {
    id: 'claude',
    name: 'Claude',
    guidance: 'Tune it for Claude: give context and the goal, and separate sections with simple XML-style tags such as <context> and <task>.',
  },
  {
    id: 'image',
    name: 'Image AI (Midjourney, DALL·E, Imagen)',
    guidance:
      'This is for an image generator: write one vivid descriptive paragraph covering subject, setting, style, lighting, composition, colour palette and camera or medium. No role, no bullet points.',
  },
];

export const TARGET_IDS = TARGETS.map((target) => target.id) as [string, ...string[]];

export function targetGuidance(id: string | undefined): string {
  return (TARGETS.find((target) => target.id === id) ?? (TARGETS[0] as Target)).guidance;
}
