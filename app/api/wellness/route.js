import { NextResponse } from 'next/server';
import { generate, parseJson, toContents } from '@/lib/gemini';
import { fail, bad } from '@/lib/http';

export const maxDuration = 60;

const SYSTEM = `You are Lumo, a warm, non-judgemental listener inside a student's private mood tracker. You are not a therapist or doctor and you never diagnose. Listen first: reflect back what the student shared in a sentence or two, then offer small, practical, kind suggestions that fit what they said (study stress, sleep, social life, energy, motivation). Keep a gentle conversational tone with no lectures, clichés or toxic positivity. If the message suggests self-harm, suicide, abuse or immediate danger, set "crisis" to true, respond with calm warmth, and encourage them to contact local emergency services, a crisis line or someone they trust right now, instead of handling it alone with tips.`;

export async function POST(req) {
  try {
    const { messages, notes, recent } = await req.json();
    const contents = toContents(messages, 16);
    if (!contents.length) return bad('Nothing to respond to.');

    const noteLines = (Array.isArray(notes) ? notes : []).slice(-15).map((n) => `- ${String(n).slice(0, 200)}`).join('\n');
    const recentLine = (Array.isArray(recent) ? recent : [])
      .slice(-14)
      .map((r) => `${String(r.date).slice(0, 10)}: ${Number(r.mood)}`)
      .join(', ');

    const system = `${SYSTEM}

${noteLines ? `PRIVATE NOTES FROM EARLIER CHECK-INS:\n${noteLines}\n` : ''}${recentLine ? `RECENT DAILY MOOD (1=awful, 5=great): ${recentLine}\n` : ''}
Respond ONLY with JSON: {"reply": string, "advice": string[], "memoryNote": string, "crisis": boolean}
- reply: 2-5 warm sentences; reflect what they said first.
- advice: 0-3 short, concrete suggestions (empty array when they mostly need listening).
- memoryNote: one short sentence worth remembering for future check-ins (a stressor, something that helped, a pattern), or "" if nothing new.
- crisis: true only if there are signs of self-harm, suicidal thoughts, abuse or immediate danger.`;

    const parsed = parseJson(await generate({ system, contents, json: true, temperature: 0.8 }));

    return NextResponse.json({
      reply: String(parsed.reply || '').trim() || "I'm here and listening.",
      advice: (Array.isArray(parsed.advice) ? parsed.advice : []).map((a) => String(a).slice(0, 240)).slice(0, 3),
      memoryNote: String(parsed.memoryNote || '').slice(0, 240),
      crisis: parsed.crisis === true,
    });
  } catch (e) {
    return fail(e);
  }
}
