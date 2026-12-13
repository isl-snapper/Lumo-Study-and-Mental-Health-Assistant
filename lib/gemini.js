const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export class GeminiError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const userTurn = (text) => [{ role: 'user', parts: [{ text }] }];

// Convert chat messages ({role:'user'|'assistant', content}) to Gemini contents.
export function toContents(messages, limit = 20) {
  const list = (Array.isArray(messages) ? messages : [])
    .slice(-limit)
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.slice(0, 4000) }],
    }));
  while (list.length && list[0].role === 'model') list.shift();
  return list;
}

export async function generate({ system, contents, json = false, temperature = 0.7, retries = 2 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError('GEMINI_API_KEY is not set on the server.', 500);
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  const body = {
    contents,
    generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(`${BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(50000),
      });
    } catch {
      throw new GeminiError('The model took too long to respond. Try fewer questions.', 504);
    }

    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    if (res.status === 429) throw new GeminiError('Rate limit reached.', 429);
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      throw new GeminiError(`Gemini error ${res.status}: ${detail}`, res.status >= 500 ? 502 : res.status);
    }

    const data = await res.json();
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!text.trim()) {
      throw new GeminiError('The model returned an empty response (it may have been blocked). Try again.', 502);
    }
    return text;
  }
}

export function parseJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {}
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {}
  }
  throw new GeminiError('The model returned malformed JSON. Please try again.', 502);
}
