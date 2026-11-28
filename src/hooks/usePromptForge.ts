import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { analyzePrompt, type AnalysisResult } from '../../shared/analyzer.js';
import { applyPattern } from '../../shared/patterns.js';
import { AUTO_LANGUAGE } from '../../shared/languages.js';
import { DEFAULT_TARGET } from '../../shared/targets.js';
import { ApiError, requestImprovement, wakeServer, type ImproveResponse } from '../api.js';

const EMPTY_PROMPT_MESSAGE = 'Type or paste a prompt first.';
const COPIED_RESET_MS = 2000;

/**
 * All PromptForge state and actions in one place, so components stay
 * presentational. Handles request cancellation, focus and announcements.
 */
export function usePromptForge() {
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState(AUTO_LANGUAGE);
  const [target, setTarget] = useState(DEFAULT_TARGET);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [improvement, setImprovement] = useState<ImproveResponse | null>(null);
  /** The exact prompt the current improvement was made from (for the test drive). */
  const [improvedFrom, setImprovedFrom] = useState('');
  const [isImproving, setIsImproving] = useState(false);
  const [copied, setCopied] = useState(false);
  /** Stage timings for the pipeline view, in milliseconds. */
  const [timings, setTimings] = useState<{ analyse?: number; rewrite?: number }>({});
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    wakeServer();
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const trimmed = prompt.trim();
  const deferredPrompt = useDeferredValue(trimmed);
  const liveAnalysis = useMemo(() => (deferredPrompt ? analyzePrompt(deferredPrompt) : null), [deferredPrompt]);

  const rejectEmpty = useCallback((): boolean => {
    if (trimmed) return false;
    setError(EMPTY_PROMPT_MESSAGE);
    textareaRef.current?.focus();
    return true;
  }, [trimmed]);

  const analyze = useCallback(
    (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      if (rejectEmpty()) return;
      setError('');
      const started = performance.now();
      const result = analyzePrompt(trimmed);
      setTimings({ analyse: performance.now() - started });
      setAnalysis(result);
      setImprovement(null);
      setStatus(`Analysis complete. Score ${result.overall} out of 100, rated ${result.grade}.`);
    },
    [rejectEmpty, trimmed],
  );

  const improve = useCallback(async () => {
    if (rejectEmpty()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setIsImproving(true);
    setImprovement(null);
    setStatus('Improving your prompt…');
    const analyseStart = performance.now();
    setAnalysis(analyzePrompt(trimmed));
    const rewriteStart = performance.now();
    setTimings({ analyse: rewriteStart - analyseStart });
    try {
      const result = await requestImprovement(trimmed, language, target, controller.signal);
      setTimings((current) => ({ ...current, rewrite: performance.now() - rewriteStart }));
      setImprovedFrom(trimmed);
      setImprovement(result);
      setStatus(`Improved prompt ready. New score ${result.analysis.overall} out of 100.`);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.');
      setStatus('');
    } finally {
      if (abortRef.current === controller) setIsImproving(false);
    }
  }, [rejectEmpty, trimmed, language, target]);

  /** Appends dictated text to the editor. */
  const appendSpoken = useCallback((text: string) => {
    const spoken = text.trim();
    if (!spoken) return;
    setPrompt((current) => (current.trim() ? `${current.trimEnd()} ${spoken}` : spoken));
    setStatus('Your speech was added to the prompt.');
    textareaRef.current?.focus();
  }, []);

  /** Ctrl/Cmd + Enter in the editor runs "Improve with AI". */
  const handleEditorKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void improve();
      }
    },
    [improve],
  );

  const applyTechnique = useCallback(
    (patternId: string) => {
      const next = applyPattern(patternId, prompt);
      setPrompt(next);
      setAnalysis(analyzePrompt(next));
      setImprovement(null);
      setStatus('Pattern applied. Your prompt was updated and re-scored.');
      textareaRef.current?.focus();
    },
    [prompt],
  );

  const copyImproved = useCallback(async () => {
    if (!improvement) return;
    try {
      await navigator.clipboard.writeText(improvement.improvedPrompt);
      setCopied(true);
      setStatus('Improved prompt copied to clipboard.');
    } catch {
      setStatus('Copy failed. Select the text and copy it manually.');
    }
  }, [improvement]);

  const editImproved = useCallback(() => {
    if (!improvement) return;
    setPrompt(improvement.improvedPrompt);
    setAnalysis(improvement.analysis);
    setImprovement(null);
    setStatus('Improved prompt moved into the editor.');
    textareaRef.current?.focus();
  }, [improvement]);

  return {
    prompt,
    setPrompt,
    language,
    setLanguage,
    target,
    setTarget,
    appendSpoken,
    analysis,
    liveAnalysis,
    improvement,
    improvedFrom,
    isImproving,
    timings,
    copied,
    error,
    status,
    textareaRef,
    analyze,
    improve,
    handleEditorKeyDown,
    applyTechnique,
    copyImproved,
    editImproved,
  };
}
