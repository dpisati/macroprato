import { InfoButton } from "./ui";
import { Bell, Clock3, CalendarPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dateKey, type Calendar, type Meal } from "./calendar";
import { calendarFile, caption, due, timeStamp } from "./reminders";

// Read the most recent persisted schedule inside the lock, including edits from other tabs.
export function useAlerts(key: string, calendar?: Calendar) {
  useEffect(() => {
    if (
      !calendar ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    )
      return;
    let active = true,
      timer: number;
    const check = async () => {
      if (!active || Notification.permission !== "granted") return;
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.active || !active) return;
      const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
      const now = new Date(),
        date = dateKey(now);
      const logKey = "mealmate.sent." + date;
      const seen: string[] = JSON.parse(localStorage.getItem(logKey) ?? "[]");
      for (const m of due(saved.calendar ?? {}, now)) {
        const id = m.i + "-" + m.time;
        if (seen.includes(id) || !active) continue;
        await reg.showNotification("MealMate", {
          tag: "meal-" + date + "-" + id,
          body: m.time + " · " + caption(m, !!saved.pt),
          icon: "/icon192.png",
        });
        seen.push(id);
        localStorage.setItem(logKey, JSON.stringify(seen));
      }
    };
    const tick = () => {
      clearTimeout(timer);
      if (Notification.permission === "granted") {
        const run = navigator.locks
          ? navigator.locks.request("mealmate-alert", check)
          : check();
        void run.catch(() => {});
      }
      timer = window.setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("storage", tick);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("storage", tick);
    };
  }, [key, calendar]);
}

export function Timing({
  date,
  meal,
  pt,
  save,
}: {
  date: string;
  meal: Meal;
  pt: boolean;
  save: (time: string, remind: boolean) => void;
}) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [error, problem] = useState(false);
  const [busy, wait] = useState(false);
  const [now, clock] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => clock(Date.now()), 10000);
    return () => clearInterval(id);
  }, []);
  const time = meal.time ?? "";
  const eligible = meal.id >= 0 && !meal.eaten;
  const stamp = timeStamp(date, time);
  const ready = eligible && stamp + 60000 > now;
  const enabled =
    !!meal.remind &&
    eligible &&
    "Notification" in window &&
    Notification.permission === "granted";
  const toggle = async () => {
    if (enabled) {
      save(time, false);
      return;
    }
    wait(true);
    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("ServiceWorkerRegistration" in window) ||
        !ServiceWorkerRegistration.prototype.showNotification
      )
        throw Error();
      const answer =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (
        answer !== "granted" ||
        !(await navigator.serviceWorker.getRegistration())?.active
      )
        throw Error();
      if (mounted.current) save(time, true);
      problem(false);
    } catch {
      problem(true);
    } finally {
      wait(false);
    }
  };
  return (
    <details className="timing">
      <summary>
        <Clock3 size={15} />
        {time || (pt ? "Definir horário" : "Set time")}
        {enabled && <Bell size={14} />}
      </summary>
      <div>
        <label>
          {pt ? "Horário local" : "Local time"}
          <input
            type="time"
            value={time}
            disabled={busy}
            onChange={(e) => {
              const value = e.target.value;
              save(value, !!value && !!meal.remind);
              problem(false);
              clock(Date.now());
            }}
          />
        </label>
        {time && (
          <button
            disabled={busy}
            onClick={() => {
              save("", false);
              problem(false);
            }}
          >
            {pt ? "Limpar horário" : "Clear time"}
          </button>
        )}
        {time && !Number.isFinite(stamp) && (
          <p role="alert">
            {pt ? "Horário local inválido." : "Invalid local time."}
          </p>
        )}
        {eligible && time && !ready && Number.isFinite(stamp) && (
          <p>{pt ? "Horário passado." : "This time has passed."}</p>
        )}
        {ready && (
          <>
            <button
              className="notify"
              disabled={busy}
              aria-pressed={enabled}
              onClick={toggle}
            >
              <Bell size={15} />
              {enabled
                ? pt
                  ? "Desativar aviso"
                  : "Turn alert off"
                : pt
                  ? "Ativar aviso"
                  : "Turn alert on"}
            </button>
            <p>
              {pt
                ? "O aviso mostra o prato e depende do app aberto e ativo."
                : "Alerts show the dish and require the app to stay open and active."}
            </p>
            {error && (
              <p role="alert">
                {pt
                  ? "Avisos indisponíveis. Confira a permissão ou use o calendário."
                  : "Alerts unavailable. Check permissions or use your calendar."}
              </p>
            )}
            <a
              download={"MealMate-" + date + "-" + meal.i + ".ics"}
              href={
                "data:text/calendar;charset=utf-8," +
                encodeURIComponent(calendarFile(date, meal, pt))
              }
            >
              <CalendarPlus size={16} />
              {pt ? "Alarme no calendário (.ics)" : "Calendar alarm (.ics)"}
            </a>
            <InfoButton
              pt={pt}
              label={pt ? "Como importar o alarme" : "Importing the alarm"}
            >
              <p>
                {pt
                  ? "Com o app fechado, use o calendário. Importe uma vez e confira o alarme. Edite ou exclua a cópia no próprio calendário."
                  : "For alerts with the app closed, import once and check the alarm. Edit or remove the copy in your calendar."}
              </p>
            </InfoButton>
          </>
        )}
      </div>
    </details>
  );
}
