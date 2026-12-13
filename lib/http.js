import { NextResponse } from 'next/server';

export const bad = (message) => NextResponse.json({ error: message }, { status: 400 });

export function fail(e) {
  const status = Number.isInteger(e?.status) ? e.status : 500;
  const message =
    status === 429
      ? 'Gemini free-tier rate limit reached. Wait a minute and try again.'
      : e?.message || 'Something went wrong.';
  return NextResponse.json({ error: message }, { status });
}
