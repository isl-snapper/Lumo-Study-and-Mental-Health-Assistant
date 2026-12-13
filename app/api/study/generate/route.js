import { NextResponse } from 'next/server';
import { generate, parseJson, userTurn, GeminiError } from '@/lib/gemini';
import { getCourse, outlineText, selectableWeeks } from '@/lib/courses';
import { MODES, DIFFICULTIES, MARK_RANGE } from '@/lib/config';
import { fail, bad } from '@/lib/http';

export const maxDuration = 60;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+n) ? Math.round(+n) : lo));

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const mode = Object.hasOwn(MODES, body.mode) ? MODES[body.mode] : null;
    if (!mode) return bad('Unknown prep mode.');
    const course = getCourse(body.courseId);
    if (!course) return bad('Unknown or unavailable course.');

    const selectable = selectableWeeks(course);
    const requested = mode.weeks ?? (Array.isArray(body.weeks) ? body.weeks.map(Number) : []);
    const weeks = [...new Set(requested)].filter((w) => selectable.includes(w)).sort((a, b) => a - b);
    if (!weeks.length) return bad('No valid weeks selected.');

    const counts = {
      mcq: clamp(body.counts?.mcq, 0, mode.limits.mcq),
      short: clamp(body.counts?.short, 0, mode.limits.short),
      long: clamp(body.counts?.long, 0, mode.limits.long),
    };
    if (counts.mcq + counts.short + counts.long === 0) return bad('Choose at least one question.');

    const diff = DIFFICULTIES.find((d) => d.level === Number(body.difficulty)) || DIFFICULTIES[2];
    const similar = Array.isArray(body.similarTo) ? body.similarTo.slice(0, 10) : [];
    const similarBlock = similar.length
      ? `\nThe student got these questions wrong. Write NEW questions that test the same underlying concepts and likely misconceptions (do not copy them):\n${similar
          .map((s, i) => `${i + 1}. [${String(s.topic || '').slice(0, 80)}] ${String(s.question || '').slice(0, 400)}`)
          .join('\n')}\n`
      : '';

    const system = `You are an experienced university examiner for the course "${course.name}". Write exam questions strictly from the provided course outline topics. Questions must be unambiguous, self-contained and answerable in a text box. Put any code in fenced markdown blocks inside the question text. Do not invent topics that are not in the outline. Respond with a single JSON object and nothing else.`;

    const prompt = `COURSE OUTLINE (weeks in scope):
${outlineText(course, weeks)}

TASK: Write exactly ${counts.mcq} multiple-choice, ${counts.short} short-answer and ${counts.long} long-answer questions.
Spread questions across the weeks in scope. Difficulty: ${diff.level}/5 (${diff.label}: ${diff.hint}).
MARKS: MCQ 1 mark (2 only if hard), short answer 2-3 marks, long answer 5-8 marks. Marks must reflect the effort required.
${similarBlock}
JSON SHAPE:
{"questions":[
 {"type":"mcq","question":"...","options":["text","text","text","text"],"answerIndex":0,"explanation":"why the answer is right","marks":1,"topic":"short concept name","week":3},
 {"type":"short","question":"...","modelAnswer":"...","marks":2,"topic":"...","week":4},
 {"type":"long","question":"...","modelAnswer":"...","rubric":["point worth marks","..."],"marks":6,"topic":"...","week":5}
]}
Rules: MCQs have exactly 4 options with no letter prefixes. "week" must be one of [${weeks.join(', ')}].`;

    const text = await generate({ system, contents: userTurn(prompt), json: true, temperature: 0.8 });
    const parsed = parseJson(text);

    const used = { mcq: 0, short: 0, long: 0 };
    const questions = [];
    for (const q of Array.isArray(parsed.questions) ? parsed.questions : []) {
      const type = q?.type;
      if (!(type in used) || used[type] >= counts[type]) continue;
      if (typeof q.question !== 'string' || !q.question.trim()) continue;

      const [lo, hi] = MARK_RANGE[type];
      const item = {
        type,
        question: q.question.trim(),
        topic: String(q.topic || 'General').slice(0, 80),
        week: Number(q.week) || null,
        marks: clamp(q.marks, lo, hi),
      };

      if (type === 'mcq') {
        const options = Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : [];
        const answer = Number(q.answerIndex);
        if (options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length) continue;
        const tagged = shuffle(options.map((t, i) => ({ t, correct: i === answer })));
        item.options = tagged.map((o) => o.t);
        item.answerIndex = tagged.findIndex((o) => o.correct);
        item.explanation = String(q.explanation || '');
      } else {
        item.modelAnswer = String(q.modelAnswer || '');
        item.rubric = Array.isArray(q.rubric) ? q.rubric.map(String).slice(0, 10) : [];
      }
      used[type]++;
      questions.push(item);
    }

    if (!questions.length) throw new GeminiError('The model did not return usable questions. Try again.', 502);

    const order = { mcq: 0, short: 1, long: 2 };
    questions.sort((a, b) => order[a.type] - order[b.type]);
    questions.forEach((q, i) => (q.id = `q${i + 1}`));

    return NextResponse.json({
      questions,
      meta: { courseId: course.id, mode: body.mode, weeks, difficulty: diff.level },
    });
  } catch (e) {
    return fail(e);
  }
}
