import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, requestTranscription } from '../api.js';

export type VoiceState = 'idle' | 'recording' | 'transcribing';

const MAX_RECORDING_MS = 60_000;
const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

export function isVoiceSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';
}

/**
 * Records speech with the microphone and has Gemini transcribe it, so voice
 * input works in any browser and any language.
 */
export function useVoiceInput(onTranscript: (text: string) => void, language = 'auto') {
  const [state, setState] = useState<VoiceState>('idle');
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const supported = isVoiceSupported();

  const stop = useCallback(() => {
    clearTimeout(stopTimerRef.current);
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  useEffect(
    () => () => {
      clearTimeout(stopTimerRef.current);
      const recorder = recorderRef.current;
      if (recorder?.state === 'recording') {
        recorder.onstop = null;
        recorder.stop();
      }
    },
    [],
  );

  const start = useCallback(async () => {
    setError('');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Microphone access was blocked. Allow the microphone for this site and try again.');
      return;
    }

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
      if (audio.size === 0) {
        setState('idle');
        setError('No audio was recorded. Please try again.');
        return;
      }
      setState('transcribing');
      try {
        const text = await requestTranscription(audio, language);
        if (text.trim()) onTranscript(text);
        else setError('No speech was detected. Try speaking a little closer to the microphone.');
      } catch (caught) {
        setError(caught instanceof ApiError ? caught.message : 'Could not transcribe the recording.');
      } finally {
        setState('idle');
      }
    };

    recorderRef.current = recorder;
    recorder.start();
    setState('recording');
    stopTimerRef.current = setTimeout(() => recorder.state === 'recording' && recorder.stop(), MAX_RECORDING_MS);
  }, [onTranscript, language]);

  const toggle = useCallback(() => {
    if (state === 'recording') stop();
    else if (state === 'idle') void start();
  }, [state, start, stop]);

  return { state, error, supported, toggle };
}
