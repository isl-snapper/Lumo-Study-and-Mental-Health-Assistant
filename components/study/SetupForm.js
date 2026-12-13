'use client';
import { useEffect, useMemo, useState } from 'react';
import { MODES, DIFFICULTIES } from '@/lib/config';

function Stepper({ label, value, max, onChange }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <div>
        <button type="button" className="btn-icon" onClick={() => onChange(Math.max(0, value - 1))}>-</button>
        <strong>{value}</strong>
        <button type="button" className="btn-icon" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
      <small>max {max}</small>
    </div>
  );
}

export default function SetupForm({ courses, busy, onStart }) {
  const available = useMemo(() => courses.filter((c) => c.available), [courses]);
  const [courseId, setCourseId] = useState('');
  const [mode, setMode] = useState('quiz');
  const [weeks, setWeeks] = useState([]);
  const [counts, setCounts] = useState({ mcq: 5, short: 2, long: 1 });
  const [difficulty, setDifficulty] = useState(3);

  useEffect(() => {
    if (!courseId && available.length) setCourseId(available[0].id);
  }, [available, courseId]);

  const course = courses.find((c) => c.id === courseId);
  const selectable = useMemo(
    () => (course?.weeks || []).filter((w) => w.selectable).map((w) => w.week),
    [course]
  );
  const limits = MODES[mode].limits;
  const activeWeeks =
    mode === 'quiz'
      ? weeks.filter((w) => selectable.includes(w))
      : MODES[mode].weeks.filter((w) => selectable.includes(w));
  const total = counts.mcq + counts.short + counts.long;
  const canStart = course && activeWeeks.length > 0 && total > 0 && !busy;
  const diff = DIFFICULTIES.find((d) => d.level === difficulty);

  function changeMode(m) {
    setMode(m);
    const l = MODES[m].limits;
    setCounts((c) => ({ mcq: Math.min(c.mcq, l.mcq), short: Math.min(c.short, l.short), long: Math.min(c.long, l.long) }));
  }
  const toggleWeek = (w) => setWeeks((cur) => (cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]));

  return (
    <section className="card">
      <h1>What are we practising?</h1>

      <label className="field">Course</label>
      <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setWeeks([]); }}>
        {courses.map((c) => (
          <option key={c.id} value={c.id} disabled={!c.available}>
            {c.name}{c.available ? '' : ' (outline file missing)'}
          </option>
        ))}
      </select>

      <label className="field">Prep type</label>
      <div className="tabs">
        {Object.entries(MODES).map(([key, m]) => (
          <button type="button" key={key} className={`tab ${mode === key ? 'tab-on' : ''}`} onClick={() => changeMode(key)}>
            <b>{m.label}</b>
            <small>{m.blurb}</small>
          </button>
        ))}
      </div>

      <label className="field">Weeks {mode === 'quiz' ? '(tap to choose)' : '(selected automatically)'}</label>
      {mode === 'quiz' ? (
        <>
          <div className="chips">
            {selectable.map((w) => (
              <button type="button" key={w} className={`chip ${weeks.includes(w) ? 'chip-on' : ''}`} onClick={() => toggleWeek(w)}>
                Week {w}
              </button>
            ))}
          </div>
          <p className="muted">
            <button type="button" className="link" onClick={() => setWeeks(selectable)}>Select all</button>
            {' · '}
            <button type="button" className="link" onClick={() => setWeeks([])}>Clear</button>
          </p>
        </>
      ) : (
        <div className="chips">
          {activeWeeks.map((w) => (
            <span key={w} className="chip chip-on chip-static">Week {w}</span>
          ))}
        </div>
      )}

      <label className="field">Question mix</label>
      <div className="steppers">
        <Stepper label="Multiple choice" value={counts.mcq} max={limits.mcq} onChange={(v) => setCounts({ ...counts, mcq: v })} />
        <Stepper label="Short answer" value={counts.short} max={limits.short} onChange={(v) => setCounts({ ...counts, short: v })} />
        <Stepper label="Long answer" value={counts.long} max={limits.long} onChange={(v) => setCounts({ ...counts, long: v })} />
      </div>

      <label className="field">Difficulty: {diff.label} ({diff.hint})</label>
      <div className="diff">
        {DIFFICULTIES.map((d) => (
          <button type="button" key={d.level} className={`tab ${difficulty === d.level ? 'tab-on' : ''}`} onClick={() => setDifficulty(d.level)}>
            <b>{d.level}</b>
            <small>{d.label}</small>
          </button>
        ))}
      </div>

      <div className="actions">
        <button className="btn btn-primary" disabled={!canStart} onClick={() => onStart({ courseId, mode, weeks: activeWeeks, counts, difficulty })}>
          {busy ? 'Writing your exam...' : 'Generate practice set'}
        </button>
      </div>
    </section>
  );
}
