'use client';
import Markdown from '@/components/Markdown';
import { MODES } from '@/lib/config';

const TYPE_LABEL = { mcq: 'Multiple choice', short: 'Short answer', long: 'Long answer' };

export default function ExamView({ session, courses, busy, onAnswer, onSubmit, onAbandon }) {
  const { questions, answers, config } = session;
  const course = courses.find((c) => c.id === config.courseId);
  const answered = questions.filter((q) => answers[q.id] !== undefined && String(answers[q.id]).trim() !== '').length;
  const totalMarks = questions.reduce((s, q) => s + q.marks, 0);

  function submit() {
    const missing = questions.length - answered;
    if (missing && !confirm(`${missing} question(s) unanswered. Submit anyway?`)) return;
    onSubmit();
  }

  return (
    <section>
      <div className="card">
        <h1>{MODES[config.mode].label}{course ? `: ${course.name}` : ''}</h1>
        <p className="muted">
          {questions.length} questions · {totalMarks} marks · difficulty {config.difficulty}/5
        </p>
        <div className="progress"><div style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
        <p className="muted">{answered} of {questions.length} answered</p>
      </div>

      {questions.map((q, i) => (
        <article className="card qrow" key={q.id}>
          <div>
            <div className="qmeta">
              <span className="badge">Q{i + 1}</span>
              <span className="badge badge-soft">{TYPE_LABEL[q.type]}</span>
              <span className="badge badge-marks">{q.marks} mark{q.marks > 1 ? 's' : ''}</span>
            </div>
            <Markdown>{q.question}</Markdown>
          </div>
          <div>
            {q.type === 'mcq' ? (
              q.options.map((opt, oi) => (
                <label key={oi} className={`option ${answers[q.id] === oi ? 'option-on' : ''}`}>
                  <input type="radio" name={q.id} checked={answers[q.id] === oi} onChange={() => onAnswer(q.id, oi)} />
                  <span><b>{'ABCD'[oi]}.</b> {opt}</span>
                </label>
              ))
            ) : (
              <textarea
                rows={q.type === 'long' ? 8 : 3}
                placeholder={q.type === 'long' ? 'Write your full answer here...' : 'Write your answer here...'}
                value={answers[q.id] ?? ''}
                onChange={(e) => onAnswer(q.id, e.target.value)}
              />
            )}
          </div>
        </article>
      ))}

      <div className="actions">
        <button className="btn btn-ghost" onClick={() => confirm('Discard this practice set?') && onAbandon()}>Discard</button>
        <button className="btn btn-primary" disabled={busy} onClick={submit}>
          {busy ? 'Grading...' : 'Submit for grading'}
        </button>
      </div>
    </section>
  );
}
