import { HelpNote } from "./ui";
import { InfoButton } from "./ui";
import { Bell, Clock3, CalendarPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dateKey, type Calendar, type Meal } from "./calendar";
import { calendarFile, caption, due, timeStamp } from "./reminders";

// Read the most recent persisted schedule inside the lock, including edits from other tabs.
export function useAlerts(key: string, calendar?: Calendar, paused = false) {
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  useEffect(() => {
    if (
      !window.Notification ||
      !navigator.serviceWorker ||
      !window.ServiceWorkerRegistration?.prototype.showNotification
    )
      return;
    const refresh = () => setPermission(Notification.permission);
    refresh();
    let handle: PermissionStatus | undefined;
    let alive = true;
    navigator.permissions
      ?.query({ name: "notifications" })
      .then((result) => {
        if (!alive) return;
        handle = result;
        handle.addEventListener("change", refresh);
        refresh();
      })
      .catch(() => {});
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      handle?.removeEventListener("change", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const request = async () => {
    const result =
      Notification.permission !== "granted"
        ? await Notification.requestPermission()
        : Notification.permission;
    setPermission(result);
    return result === "granted";
  };
  useEffect(() => {
    if (
      paused ||
      permission !== "granted" ||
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
      if (saved.alertsPaused) return;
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
  }, [key, calendar, paused, permission]);
  return { permission, request, active: !paused && permission === "granted" };
}

export type Alerts = ReturnType<typeof useAlerts>;
export function AlertSetting({
  alerts,
  paused,
  change,
  pt,
}: {
  alerts: Alerts;
  paused: boolean;
  change: (v: boolean) => void;
  pt: boolean;
}) {
  const [busy, wait] = useState(false);
  const [failed, problem] = useState(false);
  // Permissions can resolve after other settings change or this dialog closes.
  const latestChange = useRef<typeof change | null>(change);
  useEffect(() => {
    latestChange.current = change;
    return () => {
      latestChange.current = null;
    };
  }, [change]);
  const on = alerts.permission === "granted" && !paused;
  const blocked = alerts.permission === "denied";
  const unsupported = alerts.permission === "unsupported";
  const label = pt ? "Avisos de refeições" : "Meal reminders";
  const hint = unsupported
    ? pt
      ? "Indisponíveis neste navegador. Use o calendário da refeição."
      : "Unavailable in this browser. Use the meal’s calendar export."
    : busy
      ? pt
        ? "Solicitando permissão…"
        : "Requesting permission…"
      : blocked
        ? pt
          ? "Toque para tentar de novo. Se o pedido não aparecer, abra as configurações deste site no navegador e permita notificações."
          : "Tap to retry. If no prompt appears, open this site’s settings in your browser and allow notifications."
        : failed && !on
          ? pt
            ? "Não foi possível ativar. Confira a permissão do navegador."
            : "Couldn’t enable reminders. Check browser permissions."
          : paused
            ? pt
              ? "Pausados. Seus horários e alarmes do calendário continuam salvos."
              : "Paused. Your schedules and calendar alarms are unchanged."
            : pt
              ? "Ative o aviso em cada refeição. Funciona com o app aberto e ativo."
              : "Set alerts on individual meals. Keep the app open and active.";
  return (
    <div className="alert-setting">
      <Bell size={18} />
      <div>
        <strong>{label}</strong>
        <small id="alert-note" role="status">
          {hint}
        </small>
      </div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-describedby="alert-note"
        aria-checked={on}
        disabled={busy || unsupported}
        onClick={async () => {
          if (on) {
            change(true);
            return;
          }
          wait(true);
          try {
            if (await alerts.request()) {
              latestChange.current?.(false);
              problem(false);
            } else problem(true);
          } catch {
            problem(true);
          } finally {
            wait(false);
          }
        }}
      >
        <span />
      </button>
    </div>
  );
}
export function Timing({
  alerts,
  paused,
  date,
  meal,
  pt,
  save,
}: {
  alerts: Alerts;
  paused: boolean;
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
  const enabled = !!meal.remind && eligible && alerts.active;
  const toggle = async () => {
    if (enabled) {
      save(time, false);
      return;
    }
    wait(true);
    try {
      if (
        alerts.permission === "unsupported" ||
        !(await alerts.request()) ||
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
              data-primary={!enabled || undefined}
              disabled={busy || paused}
              aria-pressed={enabled}
              onClick={toggle}
            >
              <Bell size={15} />
              {paused
                ? pt
                  ? "Avisos pausados"
                  : "Alerts paused"
                : enabled
                  ? pt
                    ? "Desativar aviso"
                    : "Turn alert off"
                  : pt
                    ? "Ativar aviso"
                    : "Turn alert on"}
            </button>
            <p>
              {paused
                ? pt
                  ? "Retome em Configurações → Geral."
                  : "Resume in Settings → General."
                : pt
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
              <HelpNote title={time}>
                {pt
                  ? "Abra o arquivo .ics no calendário, confirme data e fuso horário e salve o evento."
                  : "Open the .ics file in your calendar, check the date and time zone, then save the event."}
              </HelpNote>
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
