import { NextResponse } from 'next/server';
import { generate, parseJson, userTurn } from '@/lib/gemini';
import { getCourse } from '@/lib/courses';
import { fail, bad } from '@/lib/http';

export const maxDuration = 60;

const half = (n) => Math.round(n * 2) / 2;

const cleanSpots = (list) =>
  (Array.isArray(list) ? list : [])
    .slice(0, 5)
    .map((w) => ({
      topic: String(w?.topic || '').slice(0, 80),
      detail: String(w?.detail || '').slice(0, 240),
      weeks: Array.isArray(w?.weeks) ? w.weeks.map(Number).filter(Number.isFinite) : [],
    }))
    .filter((w) => w.topic);

export async function POST(req) {
  try {
    const { courseId, questions, answers } = await req.json();
    const course = getCourse(courseId);
    if (!course) return bad('Unknown course.');
    if (!Array.isArray(questions) || !questions.length || questions.length > 80) return bad('Invalid questions.');
    const ans = answers && typeof answers === 'object' ? answers : {};

    const results = [];
    const toGrade = [];
    const otherLines = [];

    for (const q of questions) {
      const marks = Number(q.marks) || 1;
      const a = ans[q.id];
      if (q.type === 'mcq') {
        const picked = Number.isInteger(a) ? a : null;
        const correct = picked === q.answerIndex;
        results.push({
          id: q.id, type: 'mcq', marks, picked, correct,
          awarded: correct ? marks : 0,
          feedback: correct ? 'Correct.' : `${picked === null ? 'Not answered. ' : ''}${q.explanation || ''}`.trim(),
        });
        otherLines.push(`[${q.id}] MCQ, topic "${q.topic}" (week ${q.week}): student ${correct ? 'CORRECT' : picked === null ? 'LEFT BLANK' : 'WRONG'}`);
      } else {
        const text = String(a ?? '').slice(0, 4000).trim();
        const r = { id: q.id, type: q.type, marks, awarded: 0, answer: text, feedback: text ? '' : 'No answer given.' };
        results.push(r);
        if (text) {
          toGrade.push({
            r,
            item: { id: q.id, question: q.question, marks, modelAnswer: q.modelAnswer, rubric: q.rubric, studentAnswer: text },
          });
        } else {
          otherLines.push(`[${q.id}] ${q.type} answer, topic "${q.topic}" (week ${q.week}): LEFT BLANK`);
        }
      }
    }

    const system = `You are a fair, encouraging marker for the course "${course.name}". Grade student answers against the model answer and rubric, giving partial credit in 0.5 steps. Keep feedback specific and short (1-2 sentences). Respond with a single JSON object and nothing else.`;
    const prompt = `SHORT/LONG ANSWERS TO GRADE:
${toGrade.length ? JSON.stringify(toGrade.map((t) => t.item)) : '(none)'}

OTHER RESULTS (already marked; use them only to identify weak spots):
${otherLines.join('\n') || '(none)'}

Return JSON:
{"grades":[{"id":"q16","awarded":1.5,"feedback":"..."}],
 "weakSpots":[{"topic":"short concept name","detail":"what the student misunderstood, one sentence","weeks":[3]}],
 "strengths":["short phrase"],
 "summary":"2-3 sentence overall assessment"}
Rules: "awarded" must not exceed that question's marks. weakSpots: at most 5, only from wrong, weak or blank work. strengths: at most 4.`;

    const parsed = parseJson(await generate({ system, contents: userTurn(prompt), json: true, temperature: 0.3 }));

    for (const g of Array.isArray(parsed.grades) ? parsed.grades : []) {
      const hit = toGrade.find((t) => t.r.id === g.id);
      if (!hit) continue;
      hit.r.awarded = half(Math.min(hit.r.marks, Math.max(0, Number(g.awarded) || 0)));
      hit.r.feedback = String(g.feedback || '').slice(0, 400);
    }

    const totalAwarded = results.reduce((s, r) => s + r.awarded, 0);
    const totalMarks = results.reduce((s, r) => s + r.marks, 0);

    return NextResponse.json({
      results,
      totalAwarded,
      totalMarks,
      percentage: totalMarks ? Math.round((totalAwarded / totalMarks) * 100) : 0,
      weakSpots: cleanSpots(parsed.weakSpots),
      strengths: (Array.isArray(parsed.strengths) ? parsed.strengths : []).map((s) => String(s).slice(0, 80)).slice(0, 4),
      summary: String(parsed.summary || '').slice(0, 600),
    });
  } catch (e) {
    return fail(e);
  }
}
