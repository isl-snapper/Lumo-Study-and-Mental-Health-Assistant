import { NextResponse } from 'next/server';
import { generate, userTurn } from '@/lib/gemini';
import { getCourse, outlineText, selectableWeeks } from '@/lib/courses';
import { fail, bad } from '@/lib/http';

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { courseId, weakSpots } = await req.json();
    const course = getCourse(courseId);
    if (!course) return bad('Unknown course.');
    const spots = (Array.isArray(weakSpots) ? weakSpots : []).slice(0, 5);
    if (!spots.length) return bad('No weak spots to teach.');

    const weeks = [...new Set(spots.flatMap((s) => (Array.isArray(s.weeks) ? s.weeks.map(Number) : [])))].filter(
      (w) => course.weeks[w]
    );
    const outline = outlineText(course, weeks.length ? weeks : selectableWeeks(course));

    const system = `You are an excellent, patient tutor for the course "${course.name}". Teach clearly and concretely using markdown. Put code in fenced blocks.`;
    const prompt = `The student struggled with these topics:
${spots.map((s, i) => `${i + 1}. ${String(s.topic).slice(0, 80)}: ${String(s.detail || '').slice(0, 240)}`).join('\n')}

Relevant course outline:
${outline}

Write a focused mini-lecture (about 700 words). For each topic: intuition first, the key rules, one worked example, and the common mistakes. Finish with 3 quick self-check questions (no answers).`;

    const lecture = await generate({ system, contents: userTurn(prompt), temperature: 0.6 });
    return NextResponse.json({ lecture });
  } catch (e) {
    return fail(e);
  }
}
