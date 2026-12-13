import { NextResponse } from 'next/server';
import { generate, toContents } from '@/lib/gemini';
import { getCourse, outlineText } from '@/lib/courses';
import { fail, bad } from '@/lib/http';

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { messages, memory, courseId } = await req.json();
    const contents = toContents(messages, 20);
    if (!contents.length) return bad('Say something first.');

    const course = courseId ? getCourse(courseId) : null;
    let system = `You are Lumo, a friendly and knowledgeable study companion for a university student. Help with study questions, explain concepts step by step, suggest practice strategies and build study plans. Use markdown and put code in fenced blocks. Be concise and focus on helping the student understand rather than just giving answers.`;

    if (course) {
      const all = Object.keys(course.weeks).map(Number);
      system += `\n\nThe student is currently studying "${course.name}". Course outline:\n${outlineText(course, all)}`;
    }
    if (typeof memory === 'string' && memory.trim()) {
      system += `\n\nWHAT YOU KNOW ABOUT THE STUDENT (from their practice tests):\n${memory.slice(0, 3000)}\nUse this to personalise your help (revisit weak spots, build on strengths). Do not recite it unless it is relevant.`;
    }

    const reply = await generate({ system, contents, temperature: 0.7 });
    return NextResponse.json({ reply });
  } catch (e) {
    return fail(e);
  }
}
