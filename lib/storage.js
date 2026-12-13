'use client';
import { useEffect, useState } from 'react';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// useState that persists to localStorage. `ready` is false until the stored value has loaded.
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value, ready]);

  return [value, setValue, ready];
}
