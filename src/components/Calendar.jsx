import { useState, useRef, useMemo } from 'react';
import { getSubjectColor } from './SubjectCard';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_MAP = {
  Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3,
  Friday: 4, Saturday: 5, Sunday: 6,
};

function getCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  let startDow = (firstDay.getDay() + 6) % 7;
  const daysInMonth = lastDay.getDate();
  const cells = [];

  const prevMonthLast = new Date(year, month, 0).getDate();
  for (let i = startDow - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, prevMonthLast - i), otherMonth: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), otherMonth: false });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({ date: new Date(year, month + 1, d), otherMonth: true });
  }
  return cells;
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getScheduledSubjects(date, subjects) {
  const dow = (date.getDay() + 6) % 7;
  const dayName = Object.keys(DAY_MAP).find(k => DAY_MAP[k] === dow);
  if (!dayName) return [];
  return subjects
    .map((s, idx) => ({ ...s, colorIndex: idx }))
    .filter(s => s.days.includes(dayName));
}

export default function Calendar({ subjects, selectedDate, onSelectDate, attendanceRecords }) {
  const today = new Date();
  const todayKey = formatDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [flipClass, setFlipClass] = useState('');
  const [isAnimating, setIsAnimating] = useState(false); // Fix 10
  const gridRef = useRef(null);
  const touchStartY = useRef(null);

  const cells = getCalendarDays(viewYear, viewMonth);
  const selectedKey = selectedDate ? formatDateKey(selectedDate) : null;

  const currentWeekRow = useMemo(() => {
    if (viewYear !== today.getFullYear() || viewMonth !== today.getMonth()) return -1;
    const idx = cells.findIndex(c => !c.otherMonth && formatDateKey(c.date) === todayKey);
    if (idx === -1) return -1;
    return Math.floor(idx / 7);
  }, [viewYear, viewMonth, todayKey, cells]);

  // Fix 10: guarded navigation
  const navigate = (dir) => {
    if (isAnimating) return;
    setIsAnimating(true);
    setFlipClass(dir > 0 ? 'flip-forward-enter' : 'flip-backward-enter');
    setTimeout(() => {
      if (dir > 0) {
        if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
        else setViewMonth(m => m + 1);
      } else {
        if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
        else setViewMonth(m => m - 1);
      }
    }, 50);
    setTimeout(() => { setFlipClass(''); setIsAnimating(false); }, 500);
  };

  const goToToday = () => {
    const needsNav = viewYear !== today.getFullYear() || viewMonth !== today.getMonth();
    if (needsNav) {
      if (isAnimating) return;
      setIsAnimating(true);
      setFlipClass('flip-backward-enter');
      setTimeout(() => {
        setViewYear(today.getFullYear());
        setViewMonth(today.getMonth());
      }, 50);
      setTimeout(() => { setFlipClass(''); setIsAnimating(false); }, 500);
    }
    onSelectDate(new Date());
  };

  const handleTouchStart = (e) => { touchStartY.current = e.touches[0].clientY; };
  const handleTouchEnd = (e) => {
    if (touchStartY.current === null || isAnimating) return;
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) navigate(diff > 0 ? 1 : -1);
    touchStartY.current = null;
  };

  const spiralHoles = Array.from({ length: 8 }, (_, i) => i);

  // Fix 8: empty state when no subjects
  const hasSubjects = subjects.length > 0;

  return (
    <div className="calendar-wrapper">
      <div className="calendar" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        {/* Spiral binding */}
        <div className="spiral-binding">
          {spiralHoles.map(i => <div key={i} className="spiral-hole" />)}
        </div>

        {/* Header */}
        <div className="calendar-header">
          <button className="nav-arrow" onClick={() => navigate(-1)} disabled={isAnimating}>‹</button>
          <button className="today-pill" onClick={goToToday}>Today</button>
          <h2>{MONTH_NAMES[viewMonth]} {viewYear}</h2>
          <button className="nav-arrow" onClick={() => navigate(1)} disabled={isAnimating}>›</button>
        </div>

        {/* Day names */}
        <div className="calendar-days">
          {DAY_NAMES.map(d => <div key={d} className="day-name">{d}</div>)}
        </div>

        {/* Grid */}
        <div className="calendar-grid-wrapper">
          {!hasSubjects ? (
            /* Fix 8: Empty state */
            <div className="calendar-empty-state">
              <span className="calendar-empty-icon">📅</span>
              <p>Add a subject to see your schedule</p>
            </div>
          ) : (
            <div ref={gridRef} className={`calendar-grid ${flipClass}`}>
              {/* Current week highlight band */}
              {currentWeekRow >= 0 && (
                <div className="week-highlight" style={{ top: `calc(${currentWeekRow} * (100% / 6))` }} />
              )}
              {cells.map((cell, i) => {
                const key = formatDateKey(cell.date);
                const isToday = key === todayKey;
                const isSelected = key === selectedKey;
                const scheduled = getScheduledSubjects(cell.date, subjects);
                const hasClasses = scheduled.length > 0 && !cell.otherMonth;

                return (
                  <div
                    key={i}
                    className={[
                      'date-cell',
                      cell.otherMonth && 'other-month',
                      isToday && 'today',
                      isSelected && 'selected',
                      hasClasses && 'has-classes',
                    ].filter(Boolean).join(' ')}
                    onClick={(e) => {
                      if (!cell.otherMonth) onSelectDate(cell.date, e.currentTarget);
                    }}
                  >
                    <span className="date-num">{cell.date.getDate()}</span>
                    {/* Fix 5: colored pills instead of dots */}
                    {hasClasses && (
                      <div className="date-pills">
                        {scheduled.slice(0, 4).map((s) => (
                          <span
                            key={s.id}
                            className="date-pill"
                            style={{ background: getSubjectColor(s.colorIndex) }}
                          />
                        ))}
                        {scheduled.length > 4 && (
                          <span className="date-pill-overflow">+{scheduled.length - 4}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { formatDateKey, getScheduledSubjects };
