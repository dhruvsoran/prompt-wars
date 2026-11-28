import { useId } from 'react';
import { analyzePrompt, MAX_PROMPT_LENGTH } from '../../shared/analyzer.js';
import { AUTO_LANGUAGE, isMostlyNonLatin, LANGUAGES } from '../../shared/languages.js';
import { TARGETS } from '../../shared/targets.js';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds.js';
import type { usePromptForge } from '../hooks/usePromptForge.js';
import { useVoiceInput } from '../hooks/useVoiceInput.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';
import { HeatGauge } from './HeatGauge.js';

const SAMPLES: { id: string; label: UiKey; prompt: UiKey }[] = [
  { id: 'climate', label: 'sample.climate.label', prompt: 'sample.climate.prompt' },
  { id: 'landlord', label: 'sample.landlord.label', prompt: 'sample.landlord.prompt' },
  { id: 'recursion', label: 'sample.recursion.label', prompt: 'sample.recursion.prompt' },
];

/** Shown before anything is typed so every building block is visible, unlit. */
const EMPTY_DIMENSIONS = analyzePrompt('').dimensions;

interface WorkbenchProps {
  forge: ReturnType<typeof usePromptForge>;
}

/** The prompt editor (language, target, voice, examples) and the live strength gauge. */
export function Workbench({ forge }: WorkbenchProps) {
  const ids = { prompt: useId(), hint: useId(), count: useId(), shortcut: useId(), language: useId(), target: useId() };
  const voice = useVoiceInput(forge.appendSpoken, forge.language);
  const recordingSeconds = useElapsedSeconds(voice.state === 'recording');
  const nonLatin = isMostlyNonLatin(forge.prompt);
  const { t } = useI18n();

  return (
    <form className="workbench" onSubmit={forge.analyze} noValidate aria-busy={forge.isImproving}>
      <div className="workbench__editor">
        <div className="editor-head">
          <label htmlFor={ids.prompt} className="label">
            {t('editor.label')}
          </label>
          <div className="editor-tools">
            <label className="language" htmlFor={ids.language}>
              <span className="language__label">{t('editor.language')}</span>
              <select
                id={ids.language}
                className="language__select"
                value={forge.language}
                onChange={(event) => forge.setLanguage(event.target.value)}
              >
                <option value={AUTO_LANGUAGE}>{t('editor.sameAsPrompt')}</option>
                {LANGUAGES.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.native === language.name ? language.name : `${language.native} (${language.name})`}
                  </option>
                ))}
              </select>
            </label>
            <label className="language" htmlFor={ids.target}>
              <span className="language__label">{t('editor.optimiseFor')}</span>
              <select id={ids.target} className="language__select" value={forge.target} onChange={(event) => forge.setTarget(event.target.value)}>
                {TARGETS.map((target) => (
                  <option key={target.id} value={target.id}>
                    {t(`target.${target.id}` as UiKey)}
                  </option>
                ))}
              </select>
            </label>
            {voice.supported && (
              <button
                type="button"
                className={`mic mic--${voice.state}`}
                onClick={voice.toggle}
                disabled={voice.state === 'transcribing'}
                aria-pressed={voice.state === 'recording'}
              >
                <svg className="mic__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12Z" />
                </svg>
                {voice.state === 'recording'
                  ? `${t('editor.stop')} · ${recordingSeconds}s`
                  : voice.state === 'transcribing'
                    ? t('editor.transcribing')
                    : t('editor.speak')}
              </button>
            )}
          </div>
        </div>
        {voice.supported && forge.language === AUTO_LANGUAGE && <p className="muted voice-tip">{t('editor.voiceTip')}</p>}
        {voice.error && (
          <p className="error" role="alert">
            {voice.error}
          </p>
        )}
        <div id={ids.hint} className="samples">
          <span className="muted">{t('editor.tryExample')}</span>
          {SAMPLES.map((sample) => (
            <button key={sample.id} type="button" className="chip" onClick={() => forge.setPrompt(t(sample.prompt))}>
              {t(sample.label)}
            </button>
          ))}
        </div>
        <textarea
          id={ids.prompt}
          ref={forge.textareaRef}
          className="textarea"
          value={forge.prompt}
          onChange={(event) => forge.setPrompt(event.target.value)}
          onKeyDown={forge.handleEditorKeyDown}
          maxLength={MAX_PROMPT_LENGTH}
          rows={9}
          placeholder={t('editor.placeholder')}
          aria-describedby={`${ids.hint} ${ids.count} ${ids.shortcut}`}
          aria-invalid={forge.error ? true : undefined}
          aria-keyshortcuts="Control+Enter"
          spellCheck
        />
        <div className="editor-meta">
          <p id={ids.shortcut} className="muted shortcut">
            <kbd>Ctrl</kbd> + <kbd>Enter</kbd> {t('editor.shortcut')}
          </p>
          <p id={ids.count} className="muted count">
            {t('editor.characters', { count: forge.prompt.length, max: MAX_PROMPT_LENGTH })}
          </p>
        </div>
        {forge.error && (
          <p className="error" role="alert">
            {forge.error}
          </p>
        )}
        <div className="actions">
          <button type="submit" className="button button--ghost">
            {t('editor.analyse')}
          </button>
          <button type="button" className="button button--molten" onClick={forge.improve} disabled={forge.isImproving}>
            {forge.isImproving && <span className="spinner" aria-hidden="true" />}
            {forge.isImproving ? t('editor.improving') : t('editor.improve')}
          </button>
        </div>
      </div>

      <div className="workbench__gauge">
        <h2 className="gauge-title">{t('gauge.title')}</h2>
        <HeatGauge score={forge.liveAnalysis?.overall ?? null} grade={forge.liveAnalysis?.grade ?? null} />
        {nonLatin && <p className="gauge-note">{t('gauge.note')}</p>}
        <ul className="gauge-legend" aria-label={t('gauge.legend')}>
          {(forge.liveAnalysis?.dimensions ?? EMPTY_DIMENSIONS).map((dimension) => (
            <li key={dimension.id} className={dimension.passed ? 'spark spark--on' : 'spark'}>
              {t(`dim.${dimension.id}` as UiKey)}
              <span className="visually-hidden"> {dimension.passed ? t('gauge.present') : t('gauge.missing')}</span>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
