import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import './index.css';
import AddSubjectModal from './components/AddSubjectModal';
import SubjectCard, { getSubjectColor } from './components/SubjectCard';
import Calendar, { formatDateKey, getScheduledSubjects } from './components/Calendar';
import DayPopover from './components/DayPopover';

// ---- Storage helpers ----
async function storageGet(key) {
  try {
    const val = await window.storage.get(key);
    return val;
  } catch {
    // Fallback to localStorage
    return localStorage.getItem(key);
  }
}

async function storageSet(key, value) {
  try {
    await window.storage.set(key, value);
  } catch {
    // Fallback to localStorage
    localStorage.setItem(key, value);
  }
}

// ---- Day helpers ----
const DAY_MAP = {
  Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3,
  Friday: 4, Saturday: 5, Sunday: 6,
};

function getScheduledForDate(date, subjects) {
  const dow = (date.getDay() + 6) % 7;
  const dayName = Object.keys(DAY_MAP).find(k => DAY_MAP[k] === dow);
  if (!dayName) return [];
  return subjects
    .map((s, idx) => ({ ...s, colorIndex: idx }))
    .filter(s => s.days.includes(dayName));
}

// ---- Main App ----
export default function App() {
  const [subjects, setSubjects] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedAnchorEl, setSelectedAnchorEl] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const panelRightRef = useRef(null);

  // Dark mode state — initialise from localStorage (already applied by index.html script)
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('iq_theme') === 'dark'
  );

  const toggleTheme = useCallback(() => {
    setDarkMode(prev => {
      const next = !prev;
      if (next) {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('iq_theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('iq_theme', 'light');
      }
      return next;
    });
  }, []);

  const today = useMemo(() => new Date(), []);

  // Load data on mount
  useEffect(() => {
    (async () => {
      try {
        const subjectsData = await storageGet('subjects');
        if (subjectsData) {
          setSubjects(JSON.parse(subjectsData));
        }
        const attendanceData = await storageGet('attendance');
        if (attendanceData) {
          setAttendanceRecords(JSON.parse(attendanceData));
        }
      } catch (e) {
        console.error('Failed to load data:', e);
      }
      setLoaded(true);
    })();
  }, []);

  // Save subjects whenever they change
  useEffect(() => {
    if (!loaded) return;
    storageSet('subjects', JSON.stringify(subjects));
  }, [subjects, loaded]);

  // Save attendance whenever it changes
  useEffect(() => {
    if (!loaded) return;
    storageSet('attendance', JSON.stringify(attendanceRecords));
  }, [attendanceRecords, loaded]);

  // Add subject
  const handleAddSubject = useCallback((subject) => {
    setSubjects(prev => [...prev, subject]);
    setShowModal(false);
  }, []);

  // Delete subject
  const handleDeleteSubject = useCallback((id) => {
    setSubjects(prev => prev.filter(s => s.id !== id));
    // Clean up attendance records for this subject
    setAttendanceRecords(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        if (key.includes(`||${id}||`)) {
          delete next[key];
        }
      });
      return next;
    });
    setDeleteConfirm(null);
  }, []);

  // Mark attendance
  const handleMarkAttendance = useCallback((recordKey, value) => {
    setAttendanceRecords(prev => {
      const next = { ...prev };
      if (value === null) {
        delete next[recordKey];
      } else {
        next[recordKey] = value;
      }
      return next;
    });
  }, []);

  // Compute stats for a subject
  const getSubjectStats = useCallback((subject) => {
    let presentCount = 0;
    let absentCount = 0;
    Object.entries(attendanceRecords).forEach(([key, value]) => {
      if (key.includes(`||${subject.id}||`)) {
        if (value === 'present') presentCount++;
        else if (value === 'absent') absentCount++;
      }
    });
    return { presentCount, absentCount, totalCount: presentCount + absentCount };
  }, [attendanceRecords]);

  // Overall attendance (weighted average) for semester strip
  const overallAttendance = useMemo(() => {
    if (subjects.length === 0) return null;
    let totalAll = 0;
    let presentAll = 0;
    subjects.forEach(subject => {
      const stats = getSubjectStats(subject);
      const total = (subject.initialTotal || 0) + stats.totalCount;
      const present = (subject.initialPresent || 0) + stats.presentCount;
      totalAll += total;
      presentAll += present;
    });
    if (totalAll === 0) return { pct: 0, total: 0, present: 0 };
    return { pct: Math.round((presentAll / totalAll) * 100), total: totalAll, present: presentAll };
  }, [subjects, getSubjectStats]);

  // Scheduled classes for selected date
  const scheduledForSelected = selectedDate ? getScheduledForDate(selectedDate, subjects) : [];

  // Today's scheduled classes
  const todayScheduled = useMemo(() => getScheduledForDate(today, subjects), [today, subjects]);

  // Determine if we should show the "today's schedule" section
  // Show it when no date is selected OR selected date IS today (and day panel would show anyway)
  const showTodaySchedule = !selectedDate || (selectedDate && scheduledForSelected.length === 0);

  const todayDateStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const navDateStr = today.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="app-wrapper">
      {/* NAVBAR */}
      <nav className="app-navbar">
        <div className="navbar-brand">
          <span className="navbar-icon">🗓</span>
          <span className="navbar-title">AttendanceIQ</span>
        </div>
        <div className="navbar-right">
          <button className="theme-toggle" onClick={toggleTheme} title={darkMode ? 'Switch to light' : 'Switch to dark'}>
            {darkMode ? '☀️' : '🌙'}
          </button>
          <div className="navbar-date-pill">{navDateStr}</div>
        </div>
      </nav>

      <div className="app-shell">
        {/* LEFT PANEL */}
        <div className="panel-left">
          <h1 className="section-title">Subjects</h1>

          {/* Semester Overview Strip — top */}
          {subjects.length > 0 && overallAttendance && (
            <div className="semester-strip">
              <div className="semester-strip-info">
                <div className="semester-strip-label">Overall Attendance</div>
                <div className="semester-strip-bar">
                  <div
                    className="semester-strip-bar-fill"
                    style={{ width: `${Math.min(overallAttendance.pct, 100)}%` }}
                  />
                </div>
              </div>
              <div className="semester-strip-pct">{overallAttendance.pct}%</div>
            </div>
          )}

          {/* Scrollable subject cards */}
          <div className="subjects-scroll">
            {subjects.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📚</div>
                <h3>No subjects yet</h3>
                <p>Add your first subject to start tracking attendance</p>
              </div>
            ) : (
              <div className="subjects-list">
                {subjects.map((subject, index) => {
                  const stats = getSubjectStats(subject);
                  return (
                    <SubjectCard
                      key={subject.id}
                      subject={subject}
                      index={index}
                      totalClasses={stats.totalCount}
                      presentClasses={stats.presentCount}
                      absentClasses={stats.absentCount}
                      onDelete={(id) => setDeleteConfirm(id)}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Add Subject Button — spacing fix (Fix 2) */}
          <div className="add-subject-sticky">
            <button
              className={`add-subject-btn ${subjects.length === 0 ? 'pulse-attention' : ''}`}
              onClick={() => setShowModal(true)}
            >
              <span className="plus">＋</span> Add Subject
            </button>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="panel-right" ref={panelRightRef}>
          <h1 className="section-title">Calendar</h1>
          <Calendar
            subjects={subjects}
            selectedDate={selectedDate}
            onSelectDate={(date, cellEl) => {
              setSelectedDate(date);
              setSelectedAnchorEl(cellEl || null);
            }}
            attendanceRecords={attendanceRecords}
          />

          {/* Floating popover for selected date */}
          {selectedDate && selectedAnchorEl && scheduledForSelected.length > 0 && (
            <DayPopover
              date={selectedDate}
              anchorEl={selectedAnchorEl}
              containerEl={panelRightRef.current}
              scheduledClasses={scheduledForSelected}
              attendanceRecords={attendanceRecords}
              onMarkAttendance={handleMarkAttendance}
              onClose={() => { setSelectedDate(null); setSelectedAnchorEl(null); }}
            />
          )}

          {/* Today's Schedule when no date selected or selected date has no classes */}
          {showTodaySchedule && subjects.length > 0 && (
            <div className="today-schedule">
              <div className="today-schedule-header">
                <h3>{todayDateStr}</h3>
              </div>
              {todayScheduled.length > 0 ? (
                <div className="class-bars">
                  {todayScheduled.map(cls =>
                    cls.slots.map(slot => {
                      const recordKey = `${formatDateKey(today)}||${cls.id}||${slot}`;
                      const status = attendanceRecords[recordKey] || null;
                      const barClass = status === 'present'
                        ? 'marked-present'
                        : status === 'absent'
                          ? 'marked-absent'
                          : '';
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
                              className={`mark-btn present-btn ${status === 'present' ? 'active' : ''}`}
                              onClick={() => handleMarkAttendance(recordKey, status === 'present' ? null : 'present')}
                              title="Mark present"
                            >
                              ✓
                            </button>
                            <button
                              className={`mark-btn absent-btn ${status === 'absent' ? 'active' : ''}`}
                              onClick={() => handleMarkAttendance(recordKey, status === 'absent' ? null : 'absent')}
                              title="Mark absent"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="today-empty">No classes today — enjoy your day 🎉</div>
              )}
            </div>
          )}
        </div>

        {/* ADD MODAL */}
        {showModal && (
          <AddSubjectModal
            onClose={() => setShowModal(false)}
            onAdd={handleAddSubject}
          />
        )}

        {/* DELETE CONFIRM */}
        {deleteConfirm && (
          <div className="delete-confirm-overlay" onClick={() => setDeleteConfirm(null)}>
            <div className="delete-confirm-box" onClick={e => e.stopPropagation()}>
              <h3>Delete Subject?</h3>
              <p>This will remove the subject and all its attendance records. This cannot be undone.</p>
              <div className="delete-confirm-actions">
                <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>
                  Cancel
                </button>
                <button className="btn-danger" onClick={() => handleDeleteSubject(deleteConfirm)}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer className="app-footer">
        Made for students who bunk smart 🎯
      </footer>
    </div>
  );
}
