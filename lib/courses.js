import fs from 'fs';
import path from 'path';

const DIR = path.join(process.cwd(), 'data', 'courses');

// Lines that carry no teachable topics (breaks, revision, presentations).
const NON_CONTENT =
  /^((mid|end)[-\s]?semester\s+break|revision\b|project\s+presentations?|viva\b|final\s+exam|mid(term)?\s+exam)/i;

export const isSelectable = (lines) => lines.some((l) => !NON_CONTENT.test(l));

export function parseOutline(raw) {
  const weeks = {};
  let current = null;
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*Week\s+(\d+)\s*:?\s*$/i);
    if (m) {
      current = Number(m[1]);
      weeks[current] = [];
      continue;
    }
    if (current !== null && line.trim()) weeks[current].push(line.trim());
  }
  return weeks;
}

export function listCourses() {
  const config = JSON.parse(fs.readFileSync(path.join(DIR, 'courses.json'), 'utf8'));
  return config.map((c) => ({ ...c, available: fs.existsSync(path.join(DIR, c.file)) }));
}

export function getCourse(id) {
  const entry = listCourses().find((c) => c.id === id && c.available);
  if (!entry) return null;
  const raw = fs.readFileSync(path.join(DIR, entry.file), 'utf8');
  return { id: entry.id, name: entry.name, weeks: parseOutline(raw) };
}

export function selectableWeeks(course) {
  return Object.keys(course.weeks)
    .map(Number)
    .filter((w) => isSelectable(course.weeks[w]))
    .sort((a, b) => a - b);
}

export function outlineText(course, weeks) {
  return weeks
    .filter((w) => course.weeks[w]?.length)
    .map((w) => `Week ${w}:\n${course.weeks[w].map((l) => `- ${l}`).join('\n')}`)
    .join('\n\n');
}
