import { useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import { getSubjectColor } from './SubjectCard';
import { formatDateKey } from './Calendar';

export default function DayPopover({
  date,
  scheduledClasses,
  attendanceRecords,
  onMarkAttendance,
  onClose,
  anchorEl,       // the raw DOM element of the clicked date-cell
  containerEl,    // the .panel-right DOM element (positioning context)
}) {
  const dateKey = formatDateKey(date);
  const dayStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const [poppingBtn, setPoppingBtn] = useState(null);
  const popTimeout = useRef(null);

  const popoverRef = useRef(null);
  const [pos, setPos] = useState(null);
  const [isClosing, setIsClosing] = useState(false);

  // ---- Position calculation ----
  useLayoutEffect(() => {
    if (!anchorEl || !popoverRef.current || !containerEl) return;

    const cRect = containerEl.getBoundingClientRect();   // panel-right
    const aRect = anchorEl.getBoundingClientRect();       // date-cell
    const pEl = popoverRef.current;
    const pW = pEl.offsetWidth;
    const pH = pEl.offsetHeight;

    // Positions relative to the container (panel-right)
    const cellLeft = aRect.left - cRect.left;
    const cellRight = aRect.right - cRect.left;
    const cellTop = aRect.top - cRect.top;
    const cellCenterY = cellTop + aRect.height / 2;

    const gap = 12;

    // Horizontal: prefer right of cell, fall back to left
    let left = cellRight + gap;
    let invertTail = false;
    if (left + pW > cRect.width - 8) {
      left = cellLeft - pW - gap;
      invertTail = true;
    }
    left = Math.max(8, Math.min(left, cRect.width - pW - 8));

    // Vertical: centered on the cell row, clamped inside panel
    let top = cellCenterY - pH / 2;
    top = Math.max(8, Math.min(top, cRect.height - pH - 8));

    setPos({ top, left, invertTail });
  }, [anchorEl, containerEl]);

  // ---- Outside click & Escape ----
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') triggerClose(); };
    const onClick = (e) => {
      if (popoverRef.current?.contains(e.target)) return;
      if (anchorEl?.contains(e.target)) return;
      triggerClose();
    };

    document.addEventListener('keydown', onKey);
    const timerId = setTimeout(() => document.addEventListener('mousedown', onClick), 0);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
      clearTimeout(timerId);
    };
  }, [anchorEl]);

  const triggerClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(onClose, 160);
  }, [onClose]);

  const handleMark = useCallback((recordKey, value, btnId) => {
    if (popTimeout.current) clearTimeout(popTimeout.current);
    setPoppingBtn(btnId);
    popTimeout.current = setTimeout(() => setPoppingBtn(null), 280);
    onMarkAttendance(recordKey, value);
  }, [onMarkAttendance]);

  if (scheduledClasses.length === 0) return null;

  const animClass = isClosing ? 'pop-closing' : 'pop-opening';
  const origin = pos?.invertTail ? 'right center' : 'left center';

  return (
    <div
      ref={popoverRef}
      className={`day-popover ${animClass} ${pos?.invertTail ? 'tail-right' : 'tail-left'}`}
      style={{
        top: pos ? pos.top : -9999,
        left: pos ? pos.left : -9999,
        visibility: pos ? 'visible' : 'hidden',
        transformOrigin: origin,
      }}
    >
      {/* Header */}
      <div className="day-popover-header">
        <h3>{dayStr}</h3>
        <button className="day-popover-close" onClick={triggerClose}>✕</button>
      </div>

      {/* Class bars */}
      <div className="day-popover-body">
        {scheduledClasses.map(cls =>
          cls.slots.map(slot => {
            const recordKey = `${dateKey}||${cls.id}||${slot}`;
            const status = attendanceRecords[recordKey] || null;
            const barClass = status === 'present'
              ? 'marked-present'
              : status === 'absent'
                ? 'marked-absent'
                : '';
            const presentId = `${recordKey}-p`;
            const absentId = `${recordKey}-a`;

            return (
              <div key={recordKey} className={`class-bar ${barClass}`}>
                <div className="class-bar-accent" style={{ background: getSubjectColor(cls.colorIndex) }} />
                <div className="class-bar-info">
                  <div className="class-bar-name">{cls.name}</div>
                  <div className="class-bar-time">{slot}</div>
                </div>
                <div className="class-bar-actions">
                  <button
                    className={`mark-btn present-btn ${status === 'present' ? 'active' : ''} ${poppingBtn === presentId ? 'pop' : ''}`}
                    onClick={() => handleMark(recordKey, status === 'present' ? null : 'present', presentId)}
                    title="Mark present"
                  >✓</button>
                  <button
                    className={`mark-btn absent-btn ${status === 'absent' ? 'active' : ''} ${poppingBtn === absentId ? 'pop' : ''}`}
                    onClick={() => handleMark(recordKey, status === 'absent' ? null : 'absent', absentId)}
                    title="Mark absent"
                  >✕</button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
