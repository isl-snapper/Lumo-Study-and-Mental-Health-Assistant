// Study memory shape: { [courseId]: { weaknesses: [{topic, detail, count, last}], strengths: [], attempts: [{date, mode, percentage}] } }
export function mergeStudyMemory(prev, courseId, { weakSpots = [], strengths = [], percentage, mode }) {
  const course = prev[courseId] || { weaknesses: [], strengths: [], attempts: [] };
  const now = new Date().toISOString();

  const weaknesses = [...course.weaknesses];
  for (const w of weakSpots) {
    const i = weaknesses.findIndex((x) => x.topic.toLowerCase() === w.topic.toLowerCase());
    if (i >= 0) {
      weaknesses[i] = { ...weaknesses[i], detail: w.detail || weaknesses[i].detail, count: weaknesses[i].count + 1, last: now };
    } else {
      weaknesses.push({ topic: w.topic, detail: w.detail, count: 1, last: now });
    }
  }
  weaknesses.sort((a, b) => b.last.localeCompare(a.last));

  const strengthList = [...new Set([...strengths, ...course.strengths].map((s) => s.trim()).filter(Boolean))];

  return {
    ...prev,
    [courseId]: {
      weaknesses: weaknesses.slice(0, 20),
      strengths: strengthList.slice(0, 15),
      attempts: [{ date: now, mode, percentage }, ...course.attempts].slice(0, 20),
    },
  };
}

export function buildStudyMemoryText(memory, courses) {
  const lines = [];
  for (const c of courses) {
    const m = memory?.[c.id];
    if (!m) continue;
    const avg = m.attempts.length
      ? Math.round(m.attempts.reduce((s, a) => s + a.percentage, 0) / m.attempts.length)
      : null;
    lines.push(`${c.name}${avg !== null ? ` (average practice score ${avg}% over ${m.attempts.length} tests)` : ''}`);
    if (m.weaknesses.length) {
      lines.push(`  Weak: ${m.weaknesses.slice(0, 8).map((w) => `${w.topic}${w.count > 1 ? ` (missed ${w.count}x)` : ''}`).join('; ')}`);
    }
    if (m.strengths.length) lines.push(`  Strong: ${m.strengths.slice(0, 6).join('; ')}`);
  }
  return lines.join('\n');
}
