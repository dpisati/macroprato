import { useState } from "react";
import { Button } from "./button";
import { compatible } from "./catalog";
import { recipes } from "./food";
import { translator } from "./i18n";
import { copyDay, type Schedule, type Calendar } from "./calendar";
export function CopyDay({
  plans,
  keys,
  today,
  names,
  diet,
  pt,
  close,
  confirm,
}: {
  plans: Schedule[];
  keys: string[];
  today: string;
  names: string[];
  diet: number;
  pt: boolean;
  close: () => void;
  confirm: (changes: Calendar) => void;
}) {
  const [from, choose] = useState(-1),
    [dest, mark] = useState<number[]>([]);
  const t = translator(pt);
  const available = plans
    .map((s, i) => (s.meals.some((m) => compatible(m.id, diet)) ? i : -1))
    .filter((i) => i >= 0);
  const changes: Calendar = {};
  let replacing = 0,
    total = 0;
  const targets = plans.map((plan, i) => {
    if (from < 0 || from === i || keys[i] < today) return false;
    const result = copyDay(plans[from], plan, diet);
    if (dest.includes(i) && result.count) {
      changes[keys[i]] = result.plan;
      replacing += result.replaced;
      total += result.count;
    }
    return result.count > 0;
  });
  return (
    <div className="copy">
      <label>
        {pt ? "Dia de origem" : "Source day"}
        <select
          value={from}
          onChange={(e) => {
            choose(Number(e.target.value));
            mark([]);
          }}
        >
          <option value={-1}>
            {pt ? "Escolha um dia com refeições" : "Choose a day with meals"}
          </option>
          {available.map((i) => (
            <option key={i} value={i}>
              {names[i]}
            </option>
          ))}
        </select>
      </label>
      {from >= 0 && (
        <p>
          {plans[from].meals
            .filter((m) => compatible(m.id, diet))
            .map((m) => t(recipes[m.id].title))
            .join(" · ")}
        </p>
      )}
      <fieldset>
        <legend>{pt ? "Copiar para" : "Copy to"}</legend>
        <div>
          {names.map((a, i) => (
            <button
              key={i}
              disabled={!targets[i]}
              aria-pressed={dest.includes(i)}
              onClick={() =>
                mark(
                  dest.includes(i) ? dest.filter((n) => n !== i) : [...dest, i],
                )
              }
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>
      <p>
        {pt
          ? "Só serão copiadas refeições compatíveis nos mesmos horários. O histórico e as refeições consumidas serão preservados."
          : "Only compatible meals in matching slots will be copied. Past days and eaten meals are protected."}
      </p>
      {!available.length && (
        <p>
          {pt
            ? "Adicione refeições antes de repetir."
            : "Add meals before copying."}
        </p>
      )}
      {from >= 0 && !targets.some(Boolean) && (
        <p>
          {pt
            ? "Nenhum destino disponível nesta semana."
            : "No available destinations this week."}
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
      <div className="identity-actions profile-actions">
        <button className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </button>
        <Button disabled={!total} onClick={() => confirm(changes)}>
          {pt ? "Confirmar cópia" : "Confirm copy"}
        </Button>
      </div>
    </div>
  );
}
