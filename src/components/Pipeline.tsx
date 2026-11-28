import type { AnalysisResult } from '../../shared/analyzer.js';
import type { ImproveResponse } from '../api.js';
import type { DriveState, JudgeState, StagePhase } from '../hooks/useTestDrive.js';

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

const PHASE_TEXT: Record<StagePhase, string> = { idle: 'waiting', running: 'running', done: 'done', error: 'needs attention' };

/** Builds the five stages from the current app state. Exported for tests. */
export function buildStages({ analysis, improvement, isImproving, timings, drive, judge }: PipelineProps): Stage[] {
  const verification = improvement?.verification;
  const verdict = judge.verdict;
  return [
    {
      id: 'analyse',
      title: 'Analyse',
      what: 'Scores 6 building blocks, locally',
      phase: analysis ? 'done' : 'idle',
      detail: analysis ? `${analysis.overall}/100 · ${formatMs(timings.analyse)}` : 'Type a prompt',
    },
    {
      id: 'rewrite',
      title: 'Rewrite',
      what: 'Gemini rewrites in your language',
      phase: isImproving ? 'running' : improvement ? 'done' : 'idle',
      detail: isImproving
        ? 'Gemini is working…'
        : improvement
          ? `${improvement.source === 'gemini' ? 'Gemini' : 'Built-in coach'} · ${formatMs(timings.rewrite)}`
          : 'Improve with AI',
    },
    {
      id: 'verify',
      title: 'Verify',
      what: 'Quality gate re-scores the rewrite',
      phase: verification ? (verification.passed ? 'done' : 'error') : 'idle',
      detail: verification
        ? `${verification.before} → ${verification.after}${verification.replaced ? ' · replaced' : verification.passed ? ' · passed' : ''}`
        : 'Must beat the original',
    },
    {
      id: 'drive',
      title: 'Test drive',
      what: 'Runs both prompts on Gemini',
      phase: drive.phase,
      detail:
        drive.phase === 'done'
          ? `2 answers · ${formatMs(drive.ms)}`
          : drive.phase === 'running'
            ? 'Asking Gemini…'
            : drive.phase === 'error'
              ? 'Failed, retry below'
              : 'A/B real answers',
    },
    {
      id: 'judge',
      title: 'Blind judge',
      what: 'Scores answers without knowing which is which',
      phase: judge.phase,
      detail:
        judge.phase === 'done' && verdict
          ? verdict.winner === 'tie'
            ? `Tie · ${verdict.scores.improved} vs ${verdict.scores.original}`
            : `${verdict.winner === 'improved' ? 'Improved' : 'Original'} wins · ${verdict.scores.improved} vs ${verdict.scores.original}`
          : judge.phase === 'running'
            ? 'Judging…'
            : judge.phase === 'error'
              ? 'Unavailable'
              : 'Shuffled, unbiased',
    },
  ];
}

/** The five-stage Forge pipeline, shown live as each stage runs. */
export function Pipeline(props: PipelineProps) {
  const stages = buildStages(props);
  const completed = stages.filter((stage) => stage.phase === 'done').length;

  return (
    <section className="pipeline" aria-labelledby="pipeline-heading" data-reveal>
      <div className="pipeline__head">
        <h2 id="pipeline-heading">Forge pipeline</h2>
        <p className="muted">
          Not one guess: every rewrite is measured, verified, test-driven and blindly judged. <strong>{completed} of 5</strong> stages complete.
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
            <span className="visually-hidden"> Status: {PHASE_TEXT[stage.phase]}.</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
