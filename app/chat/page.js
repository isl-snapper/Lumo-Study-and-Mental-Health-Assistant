'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from '@/lib/storage';
import { postJSON } from '@/lib/api';
import { buildStudyMemoryText } from '@/lib/memory';
import Markdown from '@/components/Markdown';

export default function ChatPage() {
  const [messages, setMessages, ready] = useLocalStorage('lumo.chat', []);
  const [memory] = useLocalStorage('lumo.studyMemory', {});
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const [showMemory, setShowMemory] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    fetch('/api/courses').then((r) => r.json()).then((d) => setCourses(d.courses || [])).catch(() => {});
  }, []);

  const memoryText = useMemo(() => buildStudyMemoryText(memory, courses), [memory, courses]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  async function send(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: 'user', content: text }].slice(-100);
    setMessages(next);
    setInput('');
    setBusy(true);
    setError('');
    try {
      const data = await postJSON('/api/chat', { messages: next, memory: memoryText, courseId: courseId || null }, { onWait: setWait });
      setMessages([...next, { role: 'assistant', content: data.reply }].slice(-100));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setWait(0);
    }
  }

  if (!ready) return <div className="container"><p className="muted">Loading...</p></div>;

  return (
    <div className="chat">
      <div className="chat-tools">
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">No specific course</option>
          {courses.filter((c) => c.available).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn btn-ghost" onClick={() => setShowMemory((v) => !v)}>Memory</button>
        <button className="btn btn-ghost" onClick={() => confirm('Clear this conversation?') && setMessages([])}>Clear</button>
      </div>

      {showMemory && (
        <div className="card">
          <h2>What Lumo knows about your studies</h2>
          <pre className="answer-box">{memoryText || 'Nothing yet. Take a practice test and it fills in automatically.'}</pre>
        </div>
      )}

      <div className="chat-log">
        {messages.length === 0 && <p className="muted">Ask about a concept, get a study plan, or talk through a problem.</p>}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="bubble bubble-user">{m.content}</div>
          ) : (
            <div key={i} className="bubble bubble-bot"><Markdown>{m.content}</Markdown></div>
          )
        )}
        {busy && <div className="bubble bubble-bot muted">Thinking...</div>}
        <div ref={endRef} />
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {wait > 0 && <div className="alert alert-warn">Rate limit reached. Retrying in {wait}s...</div>}

      <form className="chat-form" onSubmit={send}>
        <textarea
          rows={2}
          placeholder="Message Lumo..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
        />
        <button className="btn btn-primary" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
