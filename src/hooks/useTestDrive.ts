import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, requestComparison, requestJudge, type CompareResponse, type Verdict } from '../api.js';

export type StagePhase = 'idle' | 'running' | 'done' | 'error';

export interface DriveState {
  phase: StagePhase;
  answers?: CompareResponse;
  error?: string;
  ms?: number;
}

export interface JudgeState {
  phase: StagePhase;
  verdict?: Verdict;
  error?: string;
  ms?: number;
}

const IDLE = { phase: 'idle' } as const;

function messageFor(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.';
}

/**
 * Pipeline stages 4 and 5: runs both prompts through Gemini, then has the
 * blind judge compare the answers. Resets whenever the prompts change.
 */
export function useTestDrive(original: string, improved: string, language: string) {
  const [drive, setDrive] = useState<DriveState>(IDLE);
  const [judge, setJudge] = useState<JudgeState>(IDLE);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setDrive(IDLE);
    setJudge(IDLE);
  }, [original, improved]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(async () => {
    if (!original || !improved) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setJudge(IDLE);
    setDrive({ phase: 'running' });
    const driveStart = performance.now();
    let answers: CompareResponse;
    try {
      answers = await requestComparison(original, improved, language, controller.signal);
    } catch (caught) {
      if (!controller.signal.aborted) setDrive({ phase: 'error', error: messageFor(caught) });
      return;
    }
    if (controller.signal.aborted) return;
    setDrive({ phase: 'done', answers, ms: performance.now() - driveStart });

    setJudge({ phase: 'running' });
    const judgeStart = performance.now();
    try {
      const verdict = await requestJudge(original, answers.original, answers.improved, language, controller.signal);
      if (!controller.signal.aborted) setJudge({ phase: 'done', verdict, ms: performance.now() - judgeStart });
    } catch (caught) {
      if (!controller.signal.aborted) setJudge({ phase: 'error', error: messageFor(caught) });
    }
  }, [original, improved, language]);

  return { drive, judge, run };
}
