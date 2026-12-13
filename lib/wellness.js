export const MOODS = [
  { value: 1, label: 'Awful', face: '😣' },
  { value: 2, label: 'Low', face: '😔' },
  { value: 3, label: 'Okay', face: '😐' },
  { value: 4, label: 'Good', face: '🙂' },
  { value: 5, label: 'Great', face: '😄' },
];

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => new Date(`${k}T12:00:00`);

export function shiftDay(key, delta) {
  const d = parseKey(key);
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}
export const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);

export function dailyAverages(entries) {
  const byDay = {};
  for (const e of entries) (byDay[e.date] ||= []).push(e.mood);
  return Object.entries(byDay)
    .map(([date, moods]) => ({ date, avg: moods.reduce((a, b) => a + b, 0) / moods.length }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// 0-100, recent days weigh more (14-day window, 15% decay per day).
export function wellbeingScore(entries, today = dayKey()) {
  const days = dailyAverages(entries).filter((d) => daysBetween(d.date, today) <= 13);
  if (!days.length) return null;
  let sum = 0;
  let weight = 0;
  for (const d of days) {
    const w = Math.pow(0.85, Math.max(0, daysBetween(d.date, today)));
    sum += ((d.avg - 1) / 4) * w;
    weight += w;
  }
  return Math.round((sum / weight) * 100);
}

export function distribution(entries, limit = 30) {
  const recent = entries.slice(0, limit);
  return MOODS.map((m) => {
    const count = recent.filter((e) => e.mood === m.value).length;
    return { ...m, count, pct: recent.length ? Math.round((count / recent.length) * 100) : 0 };
  });
}

export function streak(entries, today = dayKey()) {
  const set = new Set(entries.map((e) => e.date));
  let cursor = set.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = shiftDay(cursor, -1);
  }
  return n;
}

export function trend(entries) {
  const days = dailyAverages(entries);
  if (days.length < 4) return 'building';
  const recent = days.slice(-3);
  const before = days.slice(-7, -3);
  const avg = (a) => a.reduce((s, d) => s + d.avg, 0) / a.length;
  const diff = avg(recent) - avg(before);
  return diff > 0.3 ? 'up' : diff < -0.3 ? 'down' : 'steady';
}

export function lastDays(entries, n = 14, today = dayKey()) {
  const avgs = Object.fromEntries(dailyAverages(entries).map((d) => [d.date, d.avg]));
  return Array.from({ length: n }, (_, i) => {
    const date = shiftDay(today, i - (n - 1));
    return { date, avg: avgs[date] ?? null };
  });
}

// red (0) -> green (120)
export const hueFor = (score) => (score === null ? 210 : Math.round(score * 1.2));

export function tierFor(score) {
  if (score === null) return { label: 'Say hello', message: 'Check in for the first time and meet your plushie.' };
  if (score < 20) return { label: 'Really rough patch', message: 'Be gentle with yourself. Small steps count today.' };
  if (score < 40) return { label: 'Running low', message: 'Things feel heavy lately. You do not have to carry it alone.' };
  if (score < 60) return { label: 'Getting by', message: 'A mixed stretch. Notice what helps and do a bit more of it.' };
  if (score < 80) return { label: 'Doing well', message: 'Nice rhythm. Keep protecting the habits that work.' };
  return { label: 'Glowing', message: 'You are in a great place. Enjoy it and soak it in.' };
}
