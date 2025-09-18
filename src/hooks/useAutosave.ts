import { useEffect, useRef } from "react";
import type { Snapshot } from "../types";

const KEY = "bat_state_v2";

export function loadSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data && data.version === 2) return data as Snapshot;
    return null;
  } catch {
    return null;
  }
}

export function clearSnapshot() {
  localStorage.removeItem(KEY);
}

export function useAutosave(selector: () => Snapshot) {
  const first = useRef(true);
  useEffect(() => {
    const snap = selector();
    try {
      localStorage.setItem(KEY, JSON.stringify(snap));
    } catch {}
    if (first.current) first.current = false;
  });
}
