import type { Calendar, Meal } from "./calendar.ts";
import { dateKey } from "./calendar.ts";
import { labels } from "./plan.ts";
import { allRecipes as recipes } from "./food.ts";
import { translator } from "./i18n.ts";

export function timeStamp(date: string, time?: string) {
  if (!time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const local = new Date(date + "T" + time + ":00");
  return dateKey(local) === date &&
    local.getHours() === Number(time.slice(0, 2)) &&
    local.getMinutes() === Number(time.slice(-2))
    ? +local
    : NaN;
}
export function caption(m: Meal, pt: boolean) {
  const t = translator(pt);
  return t(labels[m.i]) + " · " + t(recipes[m.id].title);
}
function textField(value: string) {
  return value.replace(/([,;\\])/g, "\\$1").replace(/\r?\n/g, "\\n");
}
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "",
    count = 0;
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (count + n > 75) {
      result += "\r\n ";
      count = 1;
    }
    result += char;
    count += n;
  }
  return result;
}
export function calendarFile(
  date: string,
  m: Meal,
  pt: boolean,
  now = new Date(),
) {
  if (!Number.isFinite(timeStamp(date, m.time)) || m.eaten || m.id < 0)
    return "";
  const label = textField(caption(m, pt));
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MealMate//Meals//EN",
    "BEGIN:VEVENT",
    "UID:" + date + "-" + m.i + "@mealmate.local",
    "DTSTAMP:" +
      now
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d+Z/, "Z"),
    "SEQUENCE:" + Math.floor(+now / 1000),
    "DTSTART:" +
      date.replaceAll("-", "") +
      "T" +
      m.time!.replace(":", "") +
      "00",
    "DURATION:PT30M",
    "SUMMARY:" + label,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT0S",
    "DESCRIPTION:" + label,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export function due(calendar: Calendar, now: Date) {
  const date = dateKey(now);
  return (calendar[date]?.meals ?? []).filter((m) => {
    const elapsed = +now - timeStamp(date, m.time);
    return (
      m.remind && !m.eaten && !!recipes[m.id] && elapsed >= 0 && elapsed < 60000
    );
  });
}
