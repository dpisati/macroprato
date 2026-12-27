import { useState, useEffect } from "react";

// View preferences belong to this tab. Never restore a pending confirmation or draft action.
export function useTabState<T>(
  name: string,
  initial: T,
  valid: (value: T) => boolean = () => true,
) {
  const key = "plateplan.ui." + name;
  const pair = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw !== null) {
        const value = JSON.parse(raw);
        if (
          typeof value === typeof initial &&
          Array.isArray(value) === Array.isArray(initial) &&
          valid(value)
        )
          return value;
      }
    } catch {}
    return initial;
  });
  const [value] = pair;
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return pair;
}
export const indexList = (values: number[]) =>
  values.every((n) => Number.isInteger(n) && n >= 0 && n < 100);
