import { HelpNote, DateField } from "./ui";
import { Plate } from "./Plate";
import { labels } from "./plan";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateKey, offsetDate } from "./calendar";
import { DialogActions, InfoButton, Button } from "./ui";
import { useState } from "react";

import { compatible } from "./catalog";
import { allRecipes as recipes } from "./food";
import { translator } from "./i18n";
import { copyDay, type Schedule, type Calendar } from "./calendar";
export function CopyDay({
  keepPortions,
  calendar,
  destination,
  plans,
  keys,
  today,
  names,
  diet,
  avoid,
  pt,
  close,
  confirm,
}: {
  calendar: Calendar;
  keepPortions: boolean;
  destination?: number;
  plans: Schedule[];
  keys: string[];
  today: string;
  names: string[];
  diet: number;
  avoid?: string[];
  pt: boolean;
  close: () => void;
  confirm: (changes: Calendar) => void;
}) {
  const [source, choose] = useState(""),
    [dest, mark] = useState<number[]>(
      destination === undefined ? [] : [destination],
    );
  const t = translator(pt);
  const daily = destination !== undefined;
  const sources: Calendar = {
    ...calendar,
    ...Object.fromEntries(keys.map((key, i) => [key, plans[i]])),
  };
  const [start, browse] = useState(new Date(keys[0] + "T12:00:00"));
  const [unavailable, notice] = useState("");
  const canCopy = (k: string) =>
    (!daily || k !== keys[destination]) &&
    sources[k]?.meals.some((m) => compatible(m.id, diet, avoid));
  const week = Array.from({ length: 7 }, (_, i) =>
    dateKey(offsetDate(start, i)),
  );
  const available = week.filter(canCopy);
  const slots = labels
    .map((_, i) => i)
    .filter((i) =>
      week.some((k) =>
        sources[k]?.meals.some(
          (m) => m.i === i && compatible(m.id, diet, avoid),
        ),
      ),
    );
  const move = (by: number) => {
    choose("");
    notice("");
    browse(offsetDate(start, by * 7));
    if (!daily) mark([]);
  };
  const locale = pt ? "pt-BR" : "en-US";
  const short = (k: string) =>
    new Date(k + "T12:00:00")
      .toLocaleDateString(locale, { day: "numeric", month: "short" })
      .replace(" de ", " ");
  const from = sources[source];
  const dateLabel = (key: string) =>
    new Date(key + "T12:00:00").toLocaleDateString(pt ? "pt-BR" : "en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const changes: Calendar = {};
  let replacing = 0,
    total = 0;
  const targets = plans.map((plan, i) => {
    if (!from || source === keys[i] || keys[i] < today) return false;
    const result = copyDay(from, plan, diet, keepPortions, avoid);
    if (dest.includes(i) && result.count) {
      changes[keys[i]] = result.plan;
      replacing += result.replaced;
      total += result.count;
    }
    return result.count > 0;
  });
  return (
    <div className="copy">
      {daily && (
        <p className="copy-destination">
          {pt ? "Copiar para" : "Copy to"} <b>{dateLabel(keys[destination])}</b>
        </p>
      )}
      <div className="source-title">
        <strong>{pt ? "Dia de origem" : "Source day"}</strong>
        <InfoButton pt={pt} label={pt ? "Como copiar" : "Copying a day"}>
          <p>
            {pt
              ? "Escolha o dia de origem, marque os destinos e confira o número de substituições antes de confirmar."
              : "Choose a source day, select destinations and review replacements before confirming."}
          </p>
          <HelpNote title={pt ? "O que muda" : "What changes"}>
            {pt
              ? "Só copiamos refeições compatíveis nos mesmos horários. O histórico e as refeições consumidas são preservados."
              : "Only compatible meals in matching slots are copied. Past days and eaten meals are protected."}
            {source && (
              <p>
                {dateLabel(source)} · {total} {pt ? "para copiar" : "to copy"} ·{" "}
                {replacing} {pt ? "para substituir" : "to replace"}
              </p>
            )}
          </HelpNote>
        </InfoButton>
      </div>
      <div className="source-nav">
        <button
          aria-label={pt ? "Semana anterior" : "Previous week"}
          onClick={() => move(-1)}
        >
          <ChevronLeft size={16} />
        </button>
        <DateField
          pt={pt}
          label={pt ? "Escolher dia de origem" : "Choose source day"}
          value={source || unavailable || week[0]}
          display={
            short(week[0]) +
            " – " +
            short(week[6]) +
            " · " +
            week[6].slice(0, 4)
          }
          onChange={(key) => {
            const day = new Date(key + "T12:00:00");
            browse(offsetDate(day, -((day.getDay() + 6) % 7)));
            choose(canCopy(key) ? key : "");
            notice(canCopy(key) ? "" : key);
            if (!daily) mark([]);
          }}
        />
        <button
          aria-label={pt ? "Próxima semana" : "Next week"}
          onClick={() => move(1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div
        className="source-grid"
        role="group"
        aria-label={pt ? "Escolha um dia" : "Choose a day"}
      >
        {week.map((k) => {
          const date = new Date(k + "T12:00:00");
          const meals = slots.map((i) =>
            sources[k]?.meals.find(
              (m) => m.i === i && compatible(m.id, diet, avoid),
            ),
          );
          const description = [
            dateLabel(k),
            ...meals
              .map((m) =>
                m ? t(labels[m.i]) + " · " + t(recipes[m.id].title) : "",
              )
              .filter(Boolean),
          ].join(", ");
          return (
            <button
              key={k}
              title={description}
              aria-label={description}
              aria-current={k === today ? "date" : undefined}
              aria-pressed={source === k}
              disabled={!available.includes(k)}
              onClick={() => {
                notice("");
                choose(k);
                if (!daily) mark([]);
              }}
            >
              <span>
                {date
                  .toLocaleDateString(locale, { weekday: "short" })
                  .replace(".", "")}
                <b>{date.getDate()}</b>
              </span>
              {meals.map((m, i) =>
                m ? (
                  <Plate key={i} id={m.id} />
                ) : (
                  <span key={i} className="no-photo">
                    –
                  </span>
                ),
              )}
            </button>
          );
        })}
      </div>
      {from && (
        <ul className="copy-preview">
          {from.meals
            .filter((m) => compatible(m.id, diet, avoid))
            .map((m) => {
              const target = daily
                ? plans[destination].meals.find((other) => other.i === m.i)
                : undefined;
              return (
                <li key={m.i}>
                  <Plate id={m.id} />
                  <span>
                    <small>
                      {t(labels[m.i])}
                      {daily && (!target || target.eaten)
                        ? pt
                          ? " · Não será copiada"
                          : " · Skipped"
                        : ""}
                    </small>
                    {t(recipes[m.id].title)}
                  </span>
                </li>
              );
            })}
        </ul>
      )}
      {!daily && (
        <fieldset>
          <legend>{pt ? "Copiar para" : "Copy to"}</legend>
          <div>
            {names.map((a, i) => (
              <button
                key={i}
                disabled={!targets[i]}
                aria-current={keys[i] === today ? "date" : undefined}
                aria-pressed={dest.includes(i)}
                onClick={() =>
                  mark(
                    dest.includes(i)
                      ? dest.filter((n) => n !== i)
                      : [...dest, i],
                  )
                }
              >
                {a}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {unavailable && (
        <p role="status">
          {dateLabel(unavailable)} ·{" "}
          {pt
            ? "Escolha outro dia com refeições compatíveis, diferente do destino."
            : "Choose a day with compatible meals other than the destination."}
        </p>
      )}
      {!unavailable && !available.length && (
        <p>
          {pt
            ? "Nenhum outro dia com refeições. Tente outra semana."
            : "No other days with meals. Try another week."}
        </p>
      )}
      {from && (daily ? !total : !targets.some(Boolean)) && (
        <p>
          {pt
            ? "Nenhum horário compatível disponível."
            : "No matching slots available."}
        </p>
      )}
      {!!replacing && (
        <p role="alert">
          {pt
            ? "Refeições planejadas que serão substituídas"
            : "Planned meals that will be replaced"}{" "}
          · {replacing}
        </p>
      )}
      <DialogActions className="identity-actions profile-actions">
        <Button variant="secondary" className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </Button>
        <Button disabled={!total} onClick={() => confirm(changes)}>
          {pt ? "Confirmar cópia" : "Confirm copy"}
        </Button>
      </DialogActions>
    </div>
  );
}
