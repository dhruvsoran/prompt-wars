import type { DimensionResult } from '../../shared/analyzer.js';
import type { UiKey } from '../../shared/uiStrings.js';
import { useI18n } from '../i18n.js';

interface RadarChartProps {
  dimensions: DimensionResult[];
}

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 82;
const RINGS = [0.25, 0.5, 0.75, 1];

function pointAt(index: number, total: number, fraction: number): [number, number] {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return [CENTER + Math.cos(angle) * RADIUS * fraction, CENTER + Math.sin(angle) * RADIUS * fraction];
}

function toPoints(points: [number, number][]): string {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

/** Six-axis radar of the building-block scores. */
export function RadarChart({ dimensions }: RadarChartProps) {
  const { t } = useI18n();
  const label = (id: DimensionResult['id']) => t(`kind.${id}` as UiKey);
  const total = dimensions.length;
  const shape = toPoints(dimensions.map((dimension, index) => pointAt(index, total, Math.max(0.04, dimension.score / 100))));
  const summary = dimensions.map((dimension) => `${label(dimension.id)} ${dimension.score}`).join(', ');

  return (
    <svg className="radar" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={t('score.radar', { summary })}>
      {RINGS.map((ring) => (
        <polygon key={ring} className="radar__ring" points={toPoints(dimensions.map((_, index) => pointAt(index, total, ring)))} />
      ))}
      {dimensions.map((dimension, index) => {
        const [x, y] = pointAt(index, total, 1);
        return <line key={dimension.id} className="radar__axis" x1={CENTER} y1={CENTER} x2={x} y2={y} />;
      })}
      <polygon key={shape} className="radar__shape" points={shape} />
      {dimensions.map((dimension, index) => {
        const [x, y] = pointAt(index, total, Math.max(0.04, dimension.score / 100));
        return <circle key={dimension.id} className={dimension.passed ? 'radar__dot radar__dot--pass' : 'radar__dot'} cx={x} cy={y} r={3.5} />;
      })}
      {dimensions.map((dimension, index) => {
        const [x, y] = pointAt(index, total, 1.28);
        return (
          <text key={dimension.id} className="radar__label" x={x} y={y} textAnchor="middle" dominantBaseline="middle">
            {label(dimension.id)}
          </text>
        );
      })}
    </svg>
  );
}
