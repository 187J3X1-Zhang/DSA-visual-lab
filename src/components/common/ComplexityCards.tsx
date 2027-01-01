import type { ComplexityMetric } from '../../types/curriculum';
import { MathFormula } from './MathFormula';

interface ComplexityCardsProps {
  metrics: ComplexityMetric[];
}

const TONE_STYLES: Record<NonNullable<ComplexityMetric['tone']>, string> = {
  good: 'border-blue-200 bg-blue-50/70',
  warn: 'border-red-200/80 bg-red-50/45',
  bad: 'border-red-300 bg-red-50/85',
  neutral: 'border-[var(--border-soft)] bg-white',
};

const LABEL_STYLES: Record<NonNullable<ComplexityMetric['tone']>, string> = {
  good: 'text-blue-800',
  warn: 'text-red-700',
  bad: 'text-red-800',
  neutral: 'text-[var(--ink-muted)]',
};

export function ComplexityCards({ metrics }: ComplexityCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((m) => {
        const tone = m.tone ?? 'neutral';
        return (
          <div
            key={m.label}
            className={`rounded-xl border px-5 py-4 shadow-2xs ${TONE_STYLES[tone]}`}
          >
            <div className={`text-xs font-bold tracking-wide ${LABEL_STYLES[tone]}`}>
              {m.label}
            </div>
            <div className="mt-2 text-lg font-bold text-[var(--ink-primary)]">
              <MathFormula tex={m.formula} />
            </div>
            {m.note && (
              <div className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {m.note}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
