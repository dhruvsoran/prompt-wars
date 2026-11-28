// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

async function expectNoAxeViolations(container: HTMLElement): Promise<void> {
  // Colour contrast needs a real layout engine; it is verified manually in the CSS.
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

function mockFetchOnce(body: unknown, ok = true, status = 200): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue({ ok, status, json: async () => body });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Mocks fetch per URL; the app also pings /api/health on load. */
function mockRoutes(routes: Record<string, { ok?: boolean; status?: number; body: unknown }>): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (url: string) => {
    const route = routes[url] ?? { body: { status: 'ok' } };
    return { ok: route.ok ?? true, status: route.status ?? 200, json: async () => route.body };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders an accessible page with landmarks and a labelled prompt field', async () => {
    const { container } = render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Your prompt')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
    await expectNoAxeViolations(container);
  });

  it('shows a validation error when analysing an empty prompt', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Analyse prompt' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Type or paste a prompt first.');
    expect(screen.getByLabelText('Your prompt')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Your prompt')).toHaveFocus();
  });

  it('analyses a prompt, shows the score and announces it', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Climate change lesson' }));
    await user.click(screen.getByRole('button', { name: 'Analyse prompt' }));
    expect(screen.getByRole('heading', { name: 'Prompt score' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Analysis complete\. Score \d+ out of 100/);
    expect(screen.getByRole('heading', { name: 'How to improve it' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('improves a prompt with AI and lets the user reuse the result', async () => {
    const fetchMock = mockFetchOnce({
      improvedPrompt: 'You are a teacher. Explain climate change to students in 5 bullet points.',
      rationale: ['Added a role.', 'Added a format.'],
      source: 'gemini',
      analysis: { overall: 80, grade: 'Good', wordCount: 13, dimensions: [], issues: [] },
    });
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain climate change');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));

    expect(await screen.findByRole('heading', { name: 'Improved prompt' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/improve', expect.objectContaining({ method: 'POST' }));
    expect(screen.getByText(/Rewritten by Google Gemini/)).toBeInTheDocument();
    expect(screen.getByText('Added a format.')).toBeInTheDocument();
    await expectNoAxeViolations(container);

    expect(screen.getByRole('link', { name: /Open in ChatGPT/ })).toHaveAttribute(
      'href',
      `https://chatgpt.com/?q=${encodeURIComponent('You are a teacher. Explain climate change to students in 5 bullet points.')}`,
    );
    expect(screen.getByRole('link', { name: /Open in Claude/ })).toHaveAttribute('target', '_blank');
    await user.click(screen.getByRole('button', { name: 'Edit this version' }));
    expect(screen.getByLabelText('Your prompt')).toHaveValue('You are a teacher. Explain climate change to students in 5 bullet points.');
  });

  it('tells the user when Gemini was unavailable', async () => {
    mockFetchOnce({
      improvedPrompt: 'Better prompt',
      rationale: ['Reason'],
      source: 'rules',
      notice: 'Gemini rate limit reached. Wait about a minute and try again.',
      analysis: { overall: 50, grade: 'Fair', wordCount: 2, dimensions: [], issues: [] },
    });
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    expect(await screen.findByText(/Gemini rate limit reached/)).toBeInTheDocument();
  });

  it('copies the improved prompt to the clipboard', async () => {
    mockFetchOnce({
      improvedPrompt: 'Better prompt',
      rationale: ['Reason'],
      source: 'rules',
      analysis: { overall: 50, grade: 'Fair', wordCount: 2, dimensions: [], issues: [] },
    });
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Copy prompt' }));
    expect(writeText).toHaveBeenCalledWith('Better prompt');
    expect(await screen.findByText('Improved prompt copied to clipboard.')).toBeInTheDocument();
  });

  it('shows the server error message when improvement fails', async () => {
    mockFetchOnce({ error: 'Too many requests, please try again in a minute.' }, false, 429);
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests');
  });

  it('shows a friendly message when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
  });

  it('heats the live gauge as building blocks are added', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('meter', { name: /no prompt yet/ })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Your prompt'), 'You are a chef. Write a recipe for my family as a numbered list.');
    await waitFor(() => expect(screen.getByRole('meter', { name: /Live prompt score \d+ out of 100/ })).toBeInTheDocument());
    const legend = screen.getByRole('list', { name: 'Building blocks detected while you type' });
    expect(legend).toHaveTextContent('Role / persona present');
    expect(legend).toHaveTextContent('Examples missing');
  });

  it('improves the prompt with Ctrl+Enter and shows a forging state while waiting', async () => {
    let resolveFetch: (value: unknown) => void = () => undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(await screen.findByRole('heading', { name: 'Forging your prompt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Improving…' })).toBeDisabled();

    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({
        improvedPrompt: 'You are an oceanographer. Explain tides to a 10-year-old in 3 bullet points.',
        rationale: ['Added a role.'],
        source: 'gemini',
        analysis: { overall: 88, grade: 'Excellent', wordCount: 13, dimensions: [], issues: [] },
      }),
    });

    expect(await screen.findByRole('heading', { name: 'Improved prompt' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Forging your prompt' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Score before \d+, after 88/ })).toBeInTheDocument();
  });

  it('confirms the copy on the button itself', async () => {
    mockFetchOnce({
      improvedPrompt: 'Better prompt',
      rationale: ['Reason'],
      source: 'rules',
      analysis: { overall: 50, grade: 'Fair', wordCount: 2, dimensions: [], issues: [] },
    });
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Copy prompt' }));
    expect(await screen.findByRole('button', { name: 'Copied ✓' })).toBeInTheDocument();
  });

  it('throws sparks only when the prompt is white-hot', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const editor = screen.getByLabelText('Your prompt');
    await user.type(editor, 'Write a poem');
    expect(container.querySelector('.sparks')).toBeNull();
    await user.clear(editor);
    await user.type(
      editor,
      'You are an experienced science teacher. Write a summary of climate change for my class of students, so that they can prepare. Keep it under 150 words and avoid jargon. Format the answer as a numbered list. For example: 1. Burning fossil fuels.',
    );
    await waitFor(() => expect(container.querySelector('.sparks')).not.toBeNull());
  });

  it('shows a live prompt X-ray with colour-coded signals', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole('heading', { name: 'Prompt X-ray' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Your prompt'), 'You are a chef. Write something nice.');
    expect(await screen.findByRole('heading', { name: 'Prompt X-ray' })).toBeInTheDocument();
    const legend = screen.getByRole('list', { name: 'Signals found' });
    expect(legend).toHaveTextContent('Role1');
    expect(legend).toHaveTextContent('Vague2');
    expect(screen.getByText('something', { selector: 'mark' })).toBeInTheDocument();
  });

  it('draws an accessible radar chart of the breakdown', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain photosynthesis to students.');
    await user.click(screen.getByRole('button', { name: 'Analyse prompt' }));
    expect(screen.getByRole('img', { name: /Radar chart of building-block scores: Role 0, Task \d+, Context \d+/ })).toBeInTheDocument();
  });

  it('test-drives both prompts and shows the answers side by side', async () => {
    const fetchMock = mockRoutes({
      '/api/improve': {
        body: {
          improvedPrompt: 'You are an oceanographer. Explain tides in 3 bullet points.',
          rationale: ['Added a role.'],
          source: 'gemini',
          analysis: { overall: 80, grade: 'Good', wordCount: 9, dimensions: [], issues: [] },
          verification: { before: 13, after: 80, passed: true, replaced: false },
        },
      },
      '/api/compare': { body: { original: 'Tides are waves.', improved: '- The Moon pulls the ocean.' } },
      '/api/judge': {
        body: {
          winner: 'improved',
          scores: { original: 45, improved: 88 },
          ratings: {
            original: { relevance: 5, specificity: 4, structure: 4, usefulness: 5 },
            improved: { relevance: 9, specificity: 9, structure: 8, usefulness: 9 },
          },
          reason: 'The improved answer explains the cause clearly.',
        },
      },
    });
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.selectOptions(screen.getByLabelText('Language'), 'hi');
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Test drive both prompts' }));

    expect(await screen.findByText('• The Moon pulls the ocean.')).toBeInTheDocument();
    expect(screen.getByText('Tides are waves.')).toBeInTheDocument();
    const bodyFor = (url: string) => JSON.parse(fetchMock.mock.calls.find(([called]) => called === url)?.[1].body as string);
    expect(bodyFor('/api/improve')).toEqual({ prompt: 'Explain tides', language: 'hi', target: 'general' });
    expect(bodyFor('/api/compare')).toEqual({
      original: 'Explain tides',
      improved: 'You are an oceanographer. Explain tides in 3 bullet points.',
      language: 'hi',
    });
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument();

    expect(await screen.findByText(/Blind judge: The improved prompt wins/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Judge ratings out of 10' })).toHaveTextContent('Specificity4/109/10');
    expect(bodyFor('/api/judge')).toEqual({
      task: 'Explain tides',
      original: 'Tides are waves.',
      improved: '- The Moon pulls the ocean.',
      language: 'hi',
    });
    const pipeline = screen.getByRole('region', { name: 'Forge pipeline' });
    expect(pipeline).toHaveTextContent('5 of 5');
    expect(pipeline).toHaveTextContent('Improved wins · 88 vs 45');
    expect(pipeline).toHaveTextContent('13 → 80 · passed');
    await expectNoAxeViolations(container);
  });

  it('highlights the original when it wins and suggests keeping it', async () => {
    mockRoutes({
      '/api/improve': {
        body: {
          improvedPrompt: 'Better',
          rationale: ['r'],
          source: 'gemini',
          analysis: { overall: 70, grade: 'Good', wordCount: 1, dimensions: [], issues: [] },
        },
      },
      '/api/compare': { body: { original: 'A', improved: 'B' } },
      '/api/judge': {
        body: {
          winner: 'original',
          scores: { original: 100, improved: 93 },
          ratings: {
            original: { relevance: 10, specificity: 10, structure: 10, usefulness: 10 },
            improved: { relevance: 10, specificity: 9, structure: 9, usefulness: 9 },
          },
          reason: 'The original answer includes a concrete example.',
        },
      },
    });
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain recursion');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Test drive both prompts' }));
    expect(await screen.findByText(/The original prompt wins/)).toBeInTheDocument();
    expect(screen.getByText('Original 100')).toHaveClass('verdict__score--win');
    expect(screen.getByText('Improved 93')).not.toHaveClass('verdict__score--win');
    expect(screen.getByText(/already worked well for this task/)).toBeInTheDocument();
  });

  it('keeps the answers when the judge reply is malformed', async () => {
    mockRoutes({
      '/api/improve': {
        body: {
          improvedPrompt: 'Better',
          rationale: ['r'],
          source: 'gemini',
          analysis: { overall: 70, grade: 'Good', wordCount: 1, dimensions: [], issues: [] },
        },
      },
      '/api/compare': { body: { original: 'A', improved: 'B' } },
      '/api/judge': { body: { status: 'ok' } },
    });
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Test drive both prompts' }));
    expect(await screen.findByText(/Judge unavailable: The judge returned an unexpected reply/)).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
  });

  it('explains when the test drive is unavailable', async () => {
    mockRoutes({
      '/api/improve': {
        body: {
          improvedPrompt: 'Better',
          rationale: ['r'],
          source: 'rules',
          analysis: { overall: 50, grade: 'Fair', wordCount: 1, dimensions: [], issues: [] },
        },
      },
      '/api/compare': { ok: false, status: 503, body: { error: 'Test drive needs a Gemini API key on the server.' } },
    });
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'Explain tides');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await user.click(await screen.findByRole('button', { name: 'Test drive both prompts' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('needs a Gemini API key');
  });

  it('sends the chosen target AI with the prompt', async () => {
    const fetchMock = mockRoutes({
      '/api/improve': {
        body: {
          improvedPrompt: 'A misty forest at dawn',
          rationale: ['r'],
          source: 'gemini',
          analysis: { overall: 60, grade: 'Fair', wordCount: 5, dimensions: [], issues: [] },
        },
      },
    });
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('Optimise for'), 'image');
    await user.type(screen.getByLabelText('Your prompt'), 'a forest');
    await user.click(screen.getByRole('button', { name: 'Improve with AI' }));
    await screen.findByRole('heading', { name: 'Improved prompt' });
    const call = fetchMock.mock.calls.find(([url]) => url === '/api/improve') as unknown as [string, RequestInit];
    expect(JSON.parse(call[1].body as string).target).toBe('image');
  });

  it('explains live scoring for prompts in Indian scripts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'मेरे बच्चे के लिए एक कहानी लिखो');
    expect(await screen.findByText(/Live scoring reads English keywords/)).toBeInTheDocument();
  });

  it('applies a prompt pattern from the library', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Your prompt'), 'What is 17 x 23?');
    await user.click(screen.getByRole('button', { name: 'Apply Step-by-step reasoning pattern' }));
    expect((screen.getByLabelText('Your prompt') as HTMLTextAreaElement).value).toContain('step by step');
    expect(screen.getByRole('status')).toHaveTextContent('Pattern applied');
  });

  it('is fully keyboard operable', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Site language')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Pause preview' })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Language')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Optimise for')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Climate change lesson' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Your prompt')).toHaveValue('Write something about climate change for my class.');
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByLabelText('Your prompt')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Analyse prompt' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Prompt score' })).toBeInTheDocument();
  });
});
