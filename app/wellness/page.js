'use client';
import { useMemo, useState } from 'react';
import { useLocalStorage, uid } from '@/lib/storage';
import { postJSON } from '@/lib/api';
import {
  MOODS, dayKey, wellbeingScore, hueFor, distribution, streak, trend, tierFor, lastDays, dailyAverages,
} from '@/lib/wellness';
import Plushie from '@/components/wellness/Plushie';
import Markdown from '@/components/Markdown';

export default function WellnessPage() {
  const [data, setData, ready] = useLocalStorage('lumo.wellness', { entries: [], notes: [] });
  const [mood, setMood] = useState(0);
  const [text, setText] = useState('');
  const [thread, setThread] = useState([]);
  const [followUp, setFollowUp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const [crisis, setCrisis] = useState(false);

  const score = useMemo(() => wellbeingScore(data.entries), [data.entries]);
  const dist = useMemo(() => distribution(data.entries), [data.entries]);
  const days = useMemo(() => lastDays(data.entries, 14), [data.entries]);
  const recent = useMemo(
    () => dailyAverages(data.entries).slice(-14).map((d) => ({ date: d.date, mood: Math.round(d.avg * 10) / 10 })),
    [data.entries]
  );

  if (!ready) return <div className="container"><p className="muted">Loading...</p></div>;

  const hue = hueFor(score);
  const tier = tierFor(score);
  const trendLabel = { up: 'Rising', down: 'Dipping', steady: 'Steady', building: 'Building...' }[trend(data.entries)];

  const callApi = (messages) =>
    postJSON(
      '/api/wellness',
      { messages: messages.map(({ role, content }) => ({ role, content })), notes: data.notes.slice(-15), recent },
      { onWait: setWait }
    );

  function absorb(res) {
    if (res.crisis) setCrisis(true);
    if (res.memoryNote) setData((d) => ({ ...d, notes: [...d.notes, res.memoryNote].slice(-30) }));
  }

  async function submitCheckIn() {
    if (!mood || busy) return;
    setBusy(true);
    setError('');
    setCrisis(false);
    const label = MOODS[mood - 1].label;
    const first = {
      role: 'user',
      content: `Mood today: ${mood}/5 (${label}). ${text.trim() ? `What's on my mind: ${text.trim()}` : "I didn't write anything today."}`,
    };
    try {
      const res = await callApi([first]);
      const entry = { id: uid(), date: dayKey(), ts: Date.now(), mood, text: text.trim(), reply: res.reply, advice: res.advice };
      setData((d) => ({ ...d, entries: [entry, ...d.entries].slice(0, 500) }));
      absorb(res);
      setThread([first, { role: 'assistant', content: res.reply, advice: res.advice }]);
      setMood(0);
      setText('');
    } catch (e) {
      setError(e.message); // your text stays in the box if this fails
    } finally {
      setBusy(false);
      setWait(0);
    }
  }

  async function sendFollowUp() {
    const msg = followUp.trim();
    if (!msg || busy) return;
    const next = [...thread, { role: 'user', content: msg }];
    setThread(next);
    setFollowUp('');
    setBusy(true);
    setError('');
    try {
      const res = await callApi(next);
      absorb(res);
      setThread([...next, { role: 'assistant', content: res.reply, advice: res.advice }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setWait(0);
    }
  }

  return (
    <div className="wellness" style={{ '--hue': hue }}>
      <div className="container">
        <section className="hero">
          <Plushie score={score} hue={hue} />
          <div>
            <p className="eyebrow">Your wellbeing</p>
            <div className="big-pct">{score === null ? '--' : `${score}%`}</div>
            <div className="meter"><div style={{ width: `${score ?? 0}%` }} /></div>
            <h1>{tier.label}</h1>
            <p>{tier.message}</p>
          </div>
        </section>

        <div className="stat-row">
          <div className="card stat"><b>{streak(data.entries)}</b><span>day streak</span></div>
          <div className="card stat"><b>{trendLabel}</b><span>trend</span></div>
          <div className="card stat"><b>{data.entries.length}</b><span>check-ins</span></div>
        </div>

        {crisis && (
          <div className="crisis">
            It sounds like things may be really hard right now. Please reach out to your local emergency number, a crisis line,
            or someone you trust right now. You deserve support from a real person, and you do not have to go through this alone.
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        {wait > 0 && <div className="alert alert-warn">Rate limit reached. Retrying in {wait}s...</div>}

        <section className="card">
          <h2>How are you feeling today?</h2>
          <div className="moods">
            {MOODS.map((m) => (
              <button key={m.value} type="button" className={`mood-btn ${mood === m.value ? 'mood-on' : ''}`} onClick={() => setMood(m.value)}>
                <span>{m.face}</span>
                {m.label}
              </button>
            ))}
          </div>
          <label className="field">Anything on your mind? (optional)</label>
          <textarea rows={4} placeholder="Write as much or as little as you like..." value={text} onChange={(e) => setText(e.target.value)} />
          <div className="actions">
            <button className="btn btn-primary" disabled={!mood || busy} onClick={submitCheckIn}>
              {busy && thread.length === 0 ? 'Listening...' : 'Check in'}
            </button>
          </div>
        </section>

        {thread.length > 1 && (
          <section className="card">
            <h2>Lumo</h2>
            <div className="thread">
              {thread.slice(1).map((m, i) =>
                m.role === 'assistant' ? (
                  <div key={i} className="bubble bubble-bot">
                    <Markdown>{m.content}</Markdown>
                    {m.advice?.length > 0 && <ul className="advice">{m.advice.map((a) => <li key={a}>{a}</li>)}</ul>}
                  </div>
                ) : (
                  <div key={i} className="bubble bubble-user">{m.content}</div>
                )
              )}
            </div>
            <div className="chat-form">
              <textarea rows={2} placeholder="Keep talking..." value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
              <button className="btn btn-primary" disabled={busy || !followUp.trim()} onClick={sendFollowUp}>Send</button>
            </div>
          </section>
        )}

        <section className="card">
          <h2>Last 14 days</h2>
          <div className="spark-bars">
            {days.map((d) => (
              <div
                key={d.date}
                title={`${d.date}${d.avg ? `: ${d.avg.toFixed(1)}/5` : ': no check-in'}`}
                style={d.avg ? { height: `${((d.avg - 1) / 4) * 85 + 15}%`, background: `hsl(${Math.round(((d.avg - 1) / 4) * 120)} 65% 55%)` } : { height: '6%' }}
              />
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Mood mix (last 30 check-ins)</h2>
          {dist.map((d) => (
            <div className="dist-row" key={d.value}>
              <span>{d.face} {d.label}</span>
              <div className="dist-bar"><div style={{ width: `${d.pct}%`, background: `hsl(${(d.value - 1) * 30} 65% 55%)` }} /></div>
              <span>{d.pct}%</span>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>History</h2>
          {data.entries.length === 0 && <p className="muted">Your check-ins will show up here.</p>}
          {data.entries.slice(0, 10).map((e) => (
            <details key={e.id} className="hist">
              <summary>
                {MOODS[e.mood - 1].face} {e.date} <span className="muted">{e.text ? e.text.slice(0, 60) : '(no note)'}</span>
              </summary>
              {e.text && <p>{e.text}</p>}
              <Markdown>{e.reply}</Markdown>
            </details>
          ))}
        </section>

        <section className="card">
          <h2>What Lumo remembers</h2>
          {data.notes.length === 0 && <p className="muted">Notes from your check-ins appear here. You can remove any of them.</p>}
          <ul className="notes">
            {data.notes.map((n, i) => (
              <li key={i}>
                {n}{' '}
                <button className="link" onClick={() => setData((d) => ({ ...d, notes: d.notes.filter((_, j) => j !== i) }))}>forget</button>
              </li>
            ))}
          </ul>
        </section>

        <p className="muted disclaimer">
          Lumo is a supportive tool, not a doctor or therapist. If you are in crisis or thinking about hurting yourself,
          contact your local emergency number or a crisis line, or reach out to someone you trust.
        </p>
      </div>
    </div>
  );
}
