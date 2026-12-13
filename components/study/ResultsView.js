'use client';
import Markdown from '@/components/Markdown';

export default function ResultsView({ session, busy, onLecture, onPracticeMore, onNew }) {
  const { result, questions, lecture } = session;
  const byId = Object.fromEntries(result.results.map((r) => [r.id, r]));
  const wrongCount = result.results.filter((r) => r.awarded < r.marks).length;
  const tone = result.percentage >= 75 ? 'good' : result.percentage >= 50 ? 'ok' : 'low';

  return (
    <section>
      <div className={`card score score-${tone}`}>
        <div className="score-ring">{result.percentage}%</div>
        <div>
          <h1>{result.totalAwarded} / {result.totalMarks} marks</h1>
          <p>{result.summary}</p>
        </div>
      </div>

      {result.strengths.length > 0 && (
        <div className="card">
          <h2>Strengths</h2>
          <div className="chips">
            {result.strengths.map((s) => <span key={s} className="chip chip-on chip-static">{s}</span>)}
          </div>
        </div>
      )}

      <div className="card">
        <h2>Weak spots</h2>
        {result.weakSpots.length ? (
          <ul className="weak">
            {result.weakSpots.map((w) => (
              <li key={w.topic}>
                <b>{w.topic}</b>
                {w.weeks.length > 0 && <span className="muted"> (week {w.weeks.join(', ')})</span>}
                <br />
                {w.detail}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Nothing stood out. Nice work.</p>
        )}
        <p className="muted">Want a lecture on these, or more questions like the ones you missed?</p>
        <div className="actions" style={{ justifyContent: 'flex-start' }}>
          <button className="btn btn-primary" disabled={!result.weakSpots.length || busy === 'lecture'} onClick={onLecture}>
            {busy === 'lecture' ? 'Writing lecture...' : 'Teach me these topics'}
          </button>
          <button className="btn btn-primary" disabled={!wrongCount || busy === 'generating'} onClick={onPracticeMore}>
            {busy === 'generating' ? 'Writing questions...' : 'More questions like my mistakes'}
          </button>
          <button className="btn btn-ghost" onClick={onNew}>New practice set</button>
        </div>
      </div>

      {lecture && (
        <div className="card">
          <h2>Mini lecture</h2>
          <Markdown>{lecture}</Markdown>
        </div>
      )}

      <h2 className="section-title">Question review</h2>
      {questions.map((q, i) => {
        const r = byId[q.id];
        const state = r.awarded >= r.marks ? 'ok' : r.awarded > 0 ? 'part' : 'bad';
        return (
          <article key={q.id} className={`card review review-${state}`}>
            <div className="qmeta">
              <span className="badge">Q{i + 1}</span>
              <span className="badge badge-marks">{r.awarded} / {r.marks}</span>
            </div>
            <Markdown>{q.question}</Markdown>
            {q.type === 'mcq' ? (
              <ul className="options-review">
                {q.options.map((o, oi) => (
                  <li key={oi} className={oi === q.answerIndex ? 'opt-correct' : oi === r.picked ? 'opt-wrong' : ''}>
                    {'ABCD'[oi]}. {o}{oi === r.picked ? ' (your answer)' : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="label">Your answer</p>
                <pre className="answer-box">{r.answer || '(blank)'}</pre>
              </>
            )}
            {r.feedback && <p className="feedback">{r.feedback}</p>}
            {q.type !== 'mcq' && q.modelAnswer && (
              <details>
                <summary>Model answer</summary>
                <Markdown>{q.modelAnswer}</Markdown>
              </details>
            )}
          </article>
        );
      })}
    </section>
  );
}
