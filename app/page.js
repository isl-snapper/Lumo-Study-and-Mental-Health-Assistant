'use client';
import { useEffect, useState } from 'react';
import { useLocalStorage } from '@/lib/storage';
import { postJSON } from '@/lib/api';
import { mergeStudyMemory } from '@/lib/memory';
import SetupForm from '@/components/study/SetupForm';
import ExamView from '@/components/study/ExamView';
import ResultsView from '@/components/study/ResultsView';

export default function StudyPage() {
  const [courses, setCourses] = useState([]);
  // the active exam + answers + result persist, so a refresh or rate limit never loses your work
  const [session, setSession, ready] = useLocalStorage('lumo.session', null);
  const [, setMemory] = useLocalStorage('lumo.studyMemory', {});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    fetch('/api/courses')
      .then((r) => r.json())
      .then((d) => setCourses(d.courses || []))
      .catch(() => setError('Could not load courses.'));
  }, []);

  async function run(kind, fn) {
    setBusy(kind);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
      setWait(0);
    }
  }

  const startExam = (config) =>
    run('generating', async () => {
      const data = await postJSON('/api/study/generate', config, { onWait: setWait });
      setSession({ config, questions: data.questions, meta: data.meta, answers: {}, result: null, lecture: '' });
    });

  const submitExam = () =>
    run('grading', async () => {
      const { config, questions, answers } = session;
      const result = await postJSON('/api/study/grade', { courseId: config.courseId, questions, answers }, { onWait: setWait });
      setSession((s) => ({ ...s, result }));
      setMemory((m) =>
        mergeStudyMemory(m, config.courseId, {
          weakSpots: result.weakSpots,
          strengths: result.strengths,
          percentage: result.percentage,
          mode: config.mode,
        })
      );
    });

  const getLecture = () =>
    run('lecture', async () => {
      const data = await postJSON(
        '/api/study/lecture',
        { courseId: session.config.courseId, weakSpots: session.result.weakSpots },
        { onWait: setWait }
      );
      setSession((s) => ({ ...s, lecture: data.lecture }));
    });

  const practiceMore = () =>
    run('generating', async () => {
      const wrong = session.questions.filter((q) => {
        const r = session.result.results.find((x) => x.id === q.id);
        return r && r.awarded < r.marks;
      });
      const counts = {
        mcq: wrong.filter((q) => q.type === 'mcq').length,
        short: wrong.filter((q) => q.type === 'short').length,
        long: wrong.filter((q) => q.type === 'long').length,
      };
      const data = await postJSON(
        '/api/study/generate',
        {
          ...session.config,
          weeks: session.meta.weeks,
          counts,
          similarTo: wrong.slice(0, 10).map((q) => ({ question: q.question, topic: q.topic })),
        },
        { onWait: setWait }
      );
      setSession({ config: { ...session.config, counts }, questions: data.questions, meta: data.meta, answers: {}, result: null, lecture: '' });
    });

  if (!ready) return <div className="container"><p className="muted">Loading...</p></div>;

  return (
    <div className="container">
      {error && <div className="alert alert-error">{error}</div>}
      {wait > 0 && <div className="alert alert-warn">Rate limit reached. Retrying automatically in {wait}s...</div>}
      {busy === 'generating' && <div className="alert alert-warn">Writing your questions. This can take up to a minute.</div>}

      {!session && <SetupForm courses={courses} busy={busy === 'generating'} onStart={startExam} />}

      {session && !session.result && (
        <ExamView
          session={session}
          courses={courses}
          busy={busy === 'grading'}
          onAnswer={(id, value) => setSession((s) => ({ ...s, answers: { ...s.answers, [id]: value } }))}
          onSubmit={submitExam}
          onAbandon={() => setSession(null)}
        />
      )}

      {session?.result && (
        <ResultsView
          session={session}
          busy={busy}
          onLecture={getLecture}
          onPracticeMore={practiceMore}
          onNew={() => setSession(null)}
        />
      )}
    </div>
  );
}
