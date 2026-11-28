// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { useElapsedSeconds } from '../src/hooks/useElapsedSeconds';
import { isVoiceSupported, useVoiceInput } from '../src/hooks/useVoiceInput';

class FakeRecorder {
  static isTypeSupported = (type: string) => type === 'audio/webm';
  static last: FakeRecorder | null = null;
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor() {
    FakeRecorder.last = this;
  }
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x'.repeat(300)], { type: 'audio/webm' }) });
    this.onstop?.();
  }
}

function installMedia(getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))) {
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  return getUserMedia;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
});

describe('isVoiceSupported', () => {
  it('needs both a microphone API and MediaRecorder', () => {
    expect(isVoiceSupported()).toBe(false);
    installMedia();
    expect(isVoiceSupported()).toBe(true);
  });
});

describe('voice input in the app', () => {
  it('records, transcribes with Gemini and adds the speech to the prompt', async () => {
    installMedia();
    const fetchMock = vi.fn(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () => (url === '/api/transcribe' ? { text: 'मेरे लिए एक कविता लिखो' } : { status: 'ok' }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText(/Choose it under Language for the most accurate voice typing/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Language'), 'hi');

    await user.click(screen.getByRole('button', { name: 'Speak' }));
    expect(screen.getByRole('button', { name: /Stop/ })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: /Stop/ }));

    expect(await screen.findByDisplayValue('मेरे लिए एक कविता लिखो')).toBeInTheDocument();
    const call = fetchMock.mock.calls.find(([url]) => url === '/api/transcribe') as unknown as [string, RequestInit];
    const body = JSON.parse(call[1].body as string);
    expect(body.mimeType).toBe('audio/webm');
    expect(body.language).toBe('hi');
    expect(body.audio).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it('explains a blocked microphone', async () => {
    installMedia(
      vi.fn(async () => {
        throw new Error('denied');
      }),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })),
    );
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Speak' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Microphone access was blocked');
  });

  it('shows the server error when transcription fails', async () => {
    installMedia();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/transcribe'
          ? { ok: false, status: 502, json: async () => ({ error: 'Gemini rate limit reached. Wait about a minute and try again.' }) }
          : { ok: true, status: 200, json: async () => ({}) },
      ),
    );
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Speak' }));
    await user.click(screen.getByRole('button', { name: /Stop/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('rate limit');
  });

  it('asks the user to speak again when nothing was heard', async () => {
    installMedia();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url === '/api/transcribe' ? { text: '  ' } : {}) })),
    );
    const onTranscript = vi.fn();
    const { result } = renderHook(() => useVoiceInput(onTranscript));
    await act(async () => {
      result.current.toggle();
    });
    await act(async () => {
      result.current.toggle();
    });
    await vi.waitFor(() => expect(result.current.error).toMatch(/No speech was detected/));
    expect(onTranscript).not.toHaveBeenCalled();
  });

  it('stops automatically after one minute', async () => {
    installMedia();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ text: 'hi' }) })),
    );
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { result } = renderHook(() => useVoiceInput(vi.fn()));
    await act(async () => {
      result.current.toggle();
    });
    expect(result.current.state).toBe('recording');
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    expect(FakeRecorder.last?.state).toBe('inactive');
  });
});

describe('useElapsedSeconds', () => {
  it('counts while active and resets when stopped', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ active }) => useElapsedSeconds(active), { initialProps: { active: true } });
    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(result.current).toBe(3);
    rerender({ active: false });
    expect(result.current).toBe(0);
  });
});
