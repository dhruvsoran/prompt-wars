import type { Grade } from '../../shared/analyzer.js';
import { useCountUp } from '../hooks/useCountUp.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';

interface HeatGaugeProps {
  score: number | null;
  grade: Grade | null;
}

const HEAT_CLASS: Record<Grade, string> = {
  Weak: 'heat--cold',
  Fair: 'heat--warm',
  Good: 'heat--hot',
  Excellent: 'heat--white',
};

const SPARK_COUNT = 8;

/**
 * The signature element: a metal ingot that heats from cold steel to
 * white-hot as the prompt score rises. Updates live while typing, and
 * throws sparks once the prompt reaches "Excellent".
 */
export function HeatGauge({ score, grade }: HeatGaugeProps) {
  const value = score ?? 0;
  const displayed = useCountUp(value);
  const heatClass = grade ? HEAT_CLASS[grade] : 'heat--idle';
  const { t } = useI18n();

  return (
    <div className={`heat ${heatClass}`}>
      <p className="heat__reading" aria-hidden="true">
        <span className="heat__number">{score === null ? '--' : displayed}</span>
        <span className="heat__label">{grade ? t(`heat.${grade}` as UiKey) : t('heat.waiting')}</span>
      </p>
      <meter
        className="visually-hidden"
        min={0}
        max={100}
        low={40}
        high={65}
        optimum={100}
        value={value}
        aria-label={score === null ? 'Live prompt score: no prompt yet' : `Live prompt score ${score} out of 100, ${grade}`}
      />
      <div className="ingot-wrap" aria-hidden="true">
        <div className="ingot">
          <div className="ingot__fill" style={{ width: `${value}%` }} />
        </div>
        {grade === 'Excellent' && (
          <div className="sparks">
            {Array.from({ length: SPARK_COUNT }, (_, index) => (
              <span key={index} className={`sparks__particle sparks__particle--${index + 1}`} />
            ))}
          </div>
        )}
      </div>
      <p className="heat__scale" aria-hidden="true">
        <span>{t('heat.low')}</span>
        <span>{t('heat.high')}</span>
      </p>
    </div>
  );
}
