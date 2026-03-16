import { useState } from 'react';

const TIME_SLOTS = [
  '9:00 – 10:00 AM',
  '10:00 – 11:00 AM',
  '11:00 AM – 12:00 PM',
  '12:00 – 1:00 PM',
  '2:00 – 3:00 PM',
  '3:00 – 4:00 PM',
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PCT_CHIPS = [75, 80, 85];

export default function AddSubjectModal({ onClose, onAdd }) {
  const [step, setStep] = useState(1);

  // Step 1
  const [name, setName] = useState('');
  const [minPct, setMinPct] = useState(75);
  const [customPct, setCustomPct] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  // Step 2
  const [selectedDays, setSelectedDays] = useState([]);

  // Step 3
  const [selectedSlots, setSelectedSlots] = useState([]);

  // Step 4
  const [totalHeld, setTotalHeld] = useState('');
  const [attended, setAttended] = useState('');
  const [missed, setMissed] = useState('');

  const effectivePct = useCustom ? (parseInt(customPct) || 0) : minPct;

  const canContinue = () => {
    switch (step) {
      case 1: return name.trim() && effectivePct > 0 && effectivePct <= 100;
      case 2: return selectedDays.length > 0;
      case 3: return selectedSlots.length > 0;
      case 4: return true;
      default: return false;
    }
  };

  const toggleDay = (day) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const toggleSlot = (slot) => {
    setSelectedSlots(prev =>
      prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
    );
  };

  const handleAdd = () => {
    const t = parseInt(totalHeld) || 0;
    const a = parseInt(attended) || 0;
    const m = parseInt(missed) || 0;
    const subject = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: name.trim(),
      minPct: effectivePct,
      days: selectedDays,
      slots: selectedSlots,
      initialTotal: t,
      initialPresent: a,
      initialAbsent: m,
      createdAt: new Date().toISOString(),
    };
    onAdd(subject);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <h2>Add New Subject</h2>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
          <div className="step-indicators">
            {[1, 2, 3, 4].map(s => (
              <div
                key={s}
                className={`step-dot ${s === step ? 'active' : ''} ${s < step ? 'completed' : ''}`}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="modal-body">
          {step === 1 && (
            <div className="step-content" key="step1">
              <label className="form-label">Subject Name</label>
              <input
                className="form-input"
                placeholder="e.g. Data Structures"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
              <div style={{ marginTop: 20 }}>
                <label className="form-label">Minimum Attendance %</label>
                <div className="chip-group">
                  {PCT_CHIPS.map(p => (
                    <button
                      key={p}
                      className={`chip ${!useCustom && minPct === p ? 'selected' : ''}`}
                      onClick={() => { setMinPct(p); setUseCustom(false); }}
                    >
                      {p}%
                    </button>
                  ))}
                  <button
                    className={`chip ${useCustom ? 'selected' : ''}`}
                    onClick={() => setUseCustom(true)}
                  >
                    Custom
                  </button>
                </div>
                {useCustom && (
                  <input
                    className="form-input"
                    style={{ marginTop: 12, width: 120 }}
                    placeholder="e.g. 90"
                    type="number"
                    min="1"
                    max="100"
                    value={customPct}
                    onChange={e => setCustomPct(e.target.value)}
                  />
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-content" key="step2">
              <label className="form-label">Select Days</label>
              <p style={{ fontSize: '0.82rem', color: 'var(--brown)', marginBottom: 12 }}>
                Pick the days this subject is scheduled
              </p>
              <div className="chip-group">
                {DAYS.map(day => (
                  <button
                    key={day}
                    className={`chip ${selectedDays.includes(day) ? 'selected' : ''}`}
                    onClick={() => toggleDay(day)}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-content" key="step3">
              <label className="form-label">Select Time Slots</label>
              <p style={{ fontSize: '0.82rem', color: 'var(--brown)', marginBottom: 12 }}>
                Pick the time slots for this subject
              </p>
              <div className="slot-list">
                {TIME_SLOTS.map(slot => (
                  <button
                    key={slot}
                    className={`slot-item ${selectedSlots.includes(slot) ? 'selected' : ''}`}
                    onClick={() => toggleSlot(slot)}
                  >
                    <span className="slot-check">
                      {selectedSlots.includes(slot) ? '✓' : ''}
                    </span>
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="step-content" key="step4">
              <label className="form-label">Import Past Attendance</label>
              <p style={{ fontSize: '0.82rem', color: 'var(--brown)', marginBottom: 16 }}>
                Enter your existing attendance data from your college portal (optional)
              </p>
              <div className="number-row">
                <div className="number-field">
                  <label>Total classes held</label>
                  <input
                    type="number"
                    min="0"
                    value={totalHeld}
                    onChange={e => setTotalHeld(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="number-field">
                  <label>Classes attended</label>
                  <input
                    type="number"
                    min="0"
                    value={attended}
                    onChange={e => setAttended(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="number-field">
                  <label>Classes missed</label>
                  <input
                    type="number"
                    min="0"
                    value={missed}
                    onChange={e => setMissed(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          {step > 1 ? (
            <button className="btn-secondary" onClick={() => setStep(s => s - 1)}>
              ← Back
            </button>
          ) : (
            <button className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
          )}
          {step < 4 ? (
            <button
              className="btn-primary"
              disabled={!canContinue()}
              onClick={() => setStep(s => s + 1)}
            >
              Continue →
            </button>
          ) : (
            <button className="btn-primary" onClick={handleAdd}>
              Add Subject
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
