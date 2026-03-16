import { useState, useEffect, useRef } from 'react';

const SUBJECT_COLORS = [
  'var(--subject-1)', 'var(--subject-2)', 'var(--subject-3)', 'var(--subject-4)',
  'var(--subject-5)', 'var(--subject-6)', 'var(--subject-7)', 'var(--subject-8)',
];

export function getSubjectColor(index) {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}

// --- Animated counter hook ---
function useAnimatedValue(target, duration = 800) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);
  const startRef = useRef(null);

  useEffect(() => {
    const from = 0;
    const to = target;
    if (to === 0) { setDisplay(0); return; }

    startRef.current = performance.now();
    const tick = (now) => {
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out: 1 - (1-t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, duration]);

  return display;
}

// --- SVG ring component ---
function PercentRing({ pct, color, trackColor = "var(--ring-track)", size = 48, stroke = 4 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    // Animate after mount
    const timer = requestAnimationFrame(() => {
      setOffset(circumference - (Math.min(pct, 100) / 100) * circumference);
    });
    return () => cancelAnimationFrame(timer);
  }, [pct, circumference]);

  return (
    <svg width={size} height={size} className="pct-ring" viewBox={`0 0 ${size} ${size}`}>
      {/* Background track */}
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
      />
      {/* Filled arc */}
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
      />
      {/* Center text */}
      <text
        x="50%" y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fill="#fff"
        fontSize="11"
        fontWeight="700"
        fontFamily="var(--font-heading)"
      >
        {pct}%
      </text>
    </svg>
  );
}

export default function SubjectCard({ subject, index, totalClasses, presentClasses, absentClasses, onDelete }) {
  const total = (subject.initialTotal || 0) + totalClasses;
  const present = (subject.initialPresent || 0) + presentClasses;
  const absent = (subject.initialAbsent || 0) + absentClasses;
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;
  const color = getSubjectColor(index);

  // Safe bunk formula
  const safeBunk = Math.floor((present * 100 - subject.minPct * total) / subject.minPct);
  const isSafe = safeBunk >= 0;

  // Classes needed to reach threshold
  const classesNeeded = isSafe ? 0 : Math.ceil(
    (subject.minPct * total - 100 * present) / (100 - subject.minPct)
  );

  // Animated counters (Fix 3)
  const animTotal = useAnimatedValue(total);
  const animPresent = useAnimatedValue(present);
  const animAbsent = useAnimatedValue(absent);

  return (
    <div className="subject-card">
      <div className="subject-card-header" style={{ backgroundColor: color }}>
        <div>
          <h3>{subject.name}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Fix 4: SVG ring replaces flat % text */}
          <PercentRing pct={pct} color={isSafe ? 'var(--green)' : 'var(--red)'} />
          <button className="delete-btn" onClick={() => onDelete(subject.id)} title="Delete subject">
            ✕
          </button>
        </div>
      </div>
      <div className="subject-card-body">
        {/* Fix 4: Remove flat attendance-bar, ring is in the header */}
        <div className="mini-stats">
          <div className="mini-stat total">
            <div className="mini-stat-value">{animTotal}</div>
            <div className="mini-stat-label">Total</div>
          </div>
          <div className="mini-stat present">
            <div className="mini-stat-value" style={{ color: 'var(--green)' }}>{animPresent}</div>
            <div className="mini-stat-label">Present</div>
          </div>
          <div className="mini-stat absent">
            <div className="mini-stat-value" style={{ color: 'var(--red)' }}>{animAbsent}</div>
            <div className="mini-stat-label">Absent</div>
          </div>
        </div>
        {/* Fix 7: pulsing glow when safe-bunk > 0 */}
        <div className={`bunk-callout ${isSafe ? 'safe' : 'danger'} ${isSafe && safeBunk > 0 ? 'pulse-glow' : ''}`}>
          <span className="bunk-icon">{isSafe ? '🎉' : '⚠️'}</span>
          {isSafe
            ? `${safeBunk} class${safeBunk !== 1 ? 'es' : ''} safe to bunk`
            : `Attend ${classesNeeded} more to reach ${subject.minPct}%`
          }
        </div>
      </div>
    </div>
  );
}
