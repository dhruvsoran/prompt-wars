import type { AnalysisResult } from '../../shared/analyzer.js';
import type { ImproveResponse } from '../api.js';
import type { DriveState, JudgeState, StagePhase } from '../hooks/useTestDrive.js';
import { englishT, useI18n, type TranslateFn } from '../i18n.js';

interface PipelineProps {
  analysis: AnalysisResult | null;
  improvement: ImproveResponse | null;
  isImproving: boolean;
  timings: { analyse?: number; rewrite?: number };
  drive: DriveState;
  judge: JudgeState;
}

interface Stage {
  id: string;
  title: string;
  what: string;
  phase: StagePhase;
  detail: string;
}

function formatMs(ms?: number): string {
  if (ms === undefined) return '';
  return ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** Builds the five stages from the current app state. Exported for tests. */
export function buildStages({ analysis, improvement, isImproving, timings, drive, judge }: PipelineProps, t: TranslateFn = englishT): Stage[] {
  const verification = improvement?.verification;
  const verdict = judge.verdict;
  const verdictText = (): string => {
    if (!verdict) return '';
    const label =
      verdict.winner === 'tie' ? t('stage.judge.tie') : verdict.winner === 'improved' ? t('stage.judge.improvedWins') : t('stage.judge.originalWins');
    return `${label} · ${verdict.scores.improved} vs ${verdict.scores.original}`;
  };
  return [
    {
      id: 'analyse',
      title: t('stage.analyse.title'),
      what: t('stage.analyse.what'),
      phase: analysis ? 'done' : 'idle',
      detail: analysis ? `${analysis.overall}/100 · ${formatMs(timings.analyse)}` : t('stage.analyse.idle'),
    },
    {
      id: 'rewrite',
      title: t('stage.rewrite.title'),
      what: t('stage.rewrite.what'),
      phase: isImproving ? 'running' : improvement ? 'done' : 'idle',
      detail: isImproving
        ? t('stage.rewrite.running')
        : improvement
          ? `${improvement.source === 'gemini' ? t('stage.rewrite.gemini') : t('stage.rewrite.rules')} · ${formatMs(timings.rewrite)}`
          : t('stage.rewrite.idle'),
    },
    {
      id: 'verify',
      title: t('stage.verify.title'),
      what: t('stage.verify.what'),
      phase: verification ? (verification.passed ? 'done' : 'error') : 'idle',
      detail: verification
        ? `${verification.before} → ${verification.after}${
            verification.replaced ? ` · ${t('stage.verify.replaced')}` : verification.passed ? ` · ${t('stage.verify.passed')}` : ''
          }`
        : t('stage.verify.idle'),
    },
    {
      id: 'drive',
      title: t('stage.drive.title'),
      what: t('stage.drive.what'),
      phase: drive.phase,
      detail:
        drive.phase === 'done'
          ? `${t('stage.drive.done')} · ${formatMs(drive.ms)}`
          : drive.phase === 'running'
            ? t('stage.drive.running')
            : drive.phase === 'error'
              ? t('stage.drive.error')
              : t('stage.drive.idle'),
    },
    {
      id: 'judge',
      title: t('stage.judge.title'),
      what: t('stage.judge.what'),
      phase: judge.phase,
      detail:
        judge.phase === 'done' && verdict
          ? verdictText()
          : judge.phase === 'running'
            ? t('stage.judge.running')
            : judge.phase === 'error'
              ? t('stage.judge.error')
              : t('stage.judge.idle'),
    },
  ];
}

/** The five-stage Forge pipeline, shown live as each stage runs. */
export function Pipeline(props: PipelineProps) {
  const { t } = useI18n();
  const stages = buildStages(props, t);
  const completed = stages.filter((stage) => stage.phase === 'done').length;

  return (
    <section className="pipeline" aria-labelledby="pipeline-heading" data-reveal>
      <div className="pipeline__head">
        <h2 id="pipeline-heading">{t('pipeline.title')}</h2>
        <p className="muted">
          {t('pipeline.desc')} <strong>{t('pipeline.complete', { done: completed })}</strong>
        </p>
      </div>
      <ol className="pipeline__track">
        {stages.map((stage, index) => (
          <li key={stage.id} className={`stage stage--${stage.phase}`}>
            <span className="stage__node" aria-hidden="true">
              {stage.phase === 'done' ? '✓' : stage.phase === 'error' ? '!' : index + 1}
            </span>
            <span className="stage__title">{stage.title}</span>
            <span className="stage__what">{stage.what}</span>
            <span className="stage__detail">{stage.detail}</span>
            <span className="visually-hidden"> {t('pipeline.status', { status: t(`status.${stage.phase}`) })}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
