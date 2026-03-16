import { useState, useRef, useCallback } from 'react';
import { getSubjectColor } from './SubjectCard';
import { formatDateKey } from './Calendar';

export default function DayPanel({ date, scheduledClasses, attendanceRecords, onMarkAttendance, onClose }) {
  const dateKey = formatDateKey(date);
  const dayStr = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const [poppingBtn, setPoppingBtn] = useState(null);
  const popTimeout = useRef(null);

  const handleMark = useCallback((recordKey, value, btnId) => {
    // Trigger pop animation
    if (popTimeout.current) clearTimeout(popTimeout.current);
    setPoppingBtn(btnId);
    popTimeout.current = setTimeout(() => setPoppingBtn(null), 300);
    onMarkAttendance(recordKey, value);
  }, [onMarkAttendance]);

  if (scheduledClasses.length === 0) return null;

  return (
    <div className="day-panel">
      <div className="day-panel-header">
        <h3>{dayStr}</h3>
        {onClose && <button className="day-panel-close" onClick={onClose}>✕</button>}
      </div>
      <div className="class-bars">
        {scheduledClasses.map(cls => {
          return cls.slots.map(slot => {
            const recordKey = `${dateKey}||${cls.id}||${slot}`;
            const status = attendanceRecords[recordKey] || null;
            const barClass = status === 'present'
              ? 'marked-present'
              : status === 'absent'
                ? 'marked-absent'
                : '';

            const presentBtnId = `${recordKey}-present`;
            const absentBtnId = `${recordKey}-absent`;

            return (
              <div key={recordKey} className={`class-bar ${barClass}`}>
                <div
                  className="class-bar-accent"
                  style={{ background: getSubjectColor(cls.colorIndex) }}
                />
                <div className="class-bar-info">
                  <div className="class-bar-name">{cls.name}</div>
                  <div className="class-bar-time">{slot}</div>
                </div>
                <div className="class-bar-actions">
                  <button
                    className={`mark-btn present-btn ${status === 'present' ? 'active' : ''} ${poppingBtn === presentBtnId ? 'pop' : ''}`}
                    onClick={() => handleMark(recordKey, status === 'present' ? null : 'present', presentBtnId)}
                    title="Mark present"
                  >
                    ✓
                  </button>
                  <button
                    className={`mark-btn absent-btn ${status === 'absent' ? 'active' : ''} ${poppingBtn === absentBtnId ? 'pop' : ''}`}
                    onClick={() => handleMark(recordKey, status === 'absent' ? null : 'absent', absentBtnId)}
                    title="Mark absent"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          });
        })}
      </div>
    </div>
  );
}
