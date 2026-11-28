import { useMemo } from 'react';
import { segmentPrompt, type SignalKind } from '../../shared/analyzer.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';

interface PromptXrayProps {
  prompt: string;
}

const kindKey = (kind: SignalKind) => `kind.${kind}` as UiKey;

const KIND_ORDER: SignalKind[] = ['role', 'task', 'context', 'constraints', 'format', 'examples', 'vague'];

/** Live view of the prompt with every detected signal highlighted by type. */
export function PromptXray({ prompt }: PromptXrayProps) {
  const { t } = useI18n();
  const segments = useMemo(() => segmentPrompt(prompt), [prompt]);
  const counts = useMemo(() => {
    const tally = new Map<SignalKind, number>();
    for (const segment of segments) {
      if (segment.kind) tally.set(segment.kind, (tally.get(segment.kind) ?? 0) + 1);
    }
    return tally;
  }, [segments]);

  return (
    <section className="xray" aria-labelledby="xray-heading">
      <div className="xray__head">
        <h2 id="xray-heading">{t('xray.title')}</h2>
        <p className="muted">{t('xray.desc')}</p>
      </div>
      <ul className="xray__legend" aria-label={t('xray.signals')}>
        {KIND_ORDER.map((kind) => (
          <li key={kind} className={`legend legend--${kind}${counts.has(kind) ? ' legend--found' : ''}`}>
            <span className="legend__swatch" aria-hidden="true" />
            {t(kindKey(kind))}
            <span className="legend__count">{counts.get(kind) ?? 0}</span>
          </li>
        ))}
      </ul>
      <p className="xray__text">
        {segments.map((segment, index) =>
          segment.kind ? (
            <mark key={index} className={`mark mark--${segment.kind}`}>
              {segment.text}
              <span className="visually-hidden"> ({t(kindKey(segment.kind))})</span>
            </mark>
          ) : (
            <span key={index}>{segment.text}</span>
          ),
        )}
      </p>
    </section>
  );
}
