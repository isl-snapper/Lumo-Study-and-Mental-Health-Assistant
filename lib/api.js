// POST JSON. On 429 (rate limit) it waits 20s and retries, reporting the countdown via onWait.
export async function postJSON(url, body, { onWait, retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;

    if (res.status === 429 && attempt < retries) {
      for (let s = 20; s > 0; s--) {
        onWait?.(s);
        await new Promise((r) => setTimeout(r, 1000));
      }
      onWait?.(0);
      continue;
    }
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
}
