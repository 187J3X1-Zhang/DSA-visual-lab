interface PointerArrowProps {
  label: string;
  direction?: 'up' | 'down';
  tone?: 'emerald' | 'blue' | 'rose' | 'amber' | 'teal';
  sublabel?: string;
}

/* Harmonized Red & Blue visualization pointer palette */
const TONE_MAP = {
  emerald: {
    stroke: '#1d4ed8',
    badge: 'bg-blue-50 text-blue-900 border-blue-300',
  },
  blue: {
    stroke: '#1e40af',
    badge: 'bg-blue-100 text-blue-950 border-blue-400',
  },
  rose: {
    stroke: '#dc2626',
    badge: 'bg-red-50 text-red-900 border-red-300',
  },
  amber: {
    stroke: '#b91c1c',
    badge: 'bg-red-100 text-red-950 border-red-400',
  },
  teal: {
    stroke: '#2563eb',
    badge: 'bg-blue-50 text-blue-900 border-blue-300',
  },
};

export function PointerArrow({
  label,
  direction = 'up',
  tone = 'blue',
  sublabel,
}: PointerArrowProps) {
  const styles = TONE_MAP[tone];

  const arrowSvg =
    direction === 'up' ? (
      <svg width="20" height="24" viewBox="0 0 20 24" className="shrink-0" aria-hidden="true">
        <line x1="10" y1="22" x2="10" y2="5" stroke={styles.stroke} strokeWidth="2.6" strokeLinecap="round" />
        <polyline
          points="4,10.5 10,3.5 16,10.5"
          fill="none"
          stroke={styles.stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ) : (
      <svg width="20" height="24" viewBox="0 0 20 24" className="shrink-0" aria-hidden="true">
        <line x1="10" y1="2" x2="10" y2="19" stroke={styles.stroke} strokeWidth="2.6" strokeLinecap="round" />
        <polyline
          points="4,13.5 10,20.5 16,13.5"
          fill="none"
          stroke={styles.stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );

  const badge = (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono text-xs font-bold leading-snug whitespace-nowrap ${styles.badge}`}
    >
      {label}
    </span>
  );

  return (
    <div className="inline-flex flex-col items-center gap-0.5 select-none">
      {direction === 'up' ? (
        <>
          {arrowSvg}
          {badge}
          {sublabel && (
            <span className="text-xs text-[var(--ink-muted)] whitespace-nowrap">{sublabel}</span>
          )}
        </>
      ) : (
        <>
          {sublabel && (
            <span className="text-xs text-[var(--ink-muted)] whitespace-nowrap">{sublabel}</span>
          )}
          {badge}
          {arrowSvg}
        </>
      )}
    </div>
  );
}
