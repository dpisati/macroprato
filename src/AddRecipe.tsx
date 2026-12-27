import { DateField } from "./ui";
import { useState } from "react";
import { DialogActions, Button, Checkbox } from "./ui";
import { Plate } from "./Plate";
import { allRecipes as recipes } from "./food";
import { translator } from "./i18n";
import { labels, type Profile } from "./plan";
import { emptyDay, editMeal, type Schedule, type Calendar } from "./calendar";
export function AddRecipe({
  id,
  initial,
  today,
  pt,
  x,
  calendar,
  blocked,
  close,

  save,
}: {
  id: number;
  initial: string;
  today: string;
  pt: boolean;
  x: Profile;
  calendar: Calendar;
  blocked: boolean;
  close: () => void;

  save: (key: string, plan: Schedule) => void;
}) {
  const [date, setDate] = useState(initial),
    [slots, pick] = useState<number[]>([]);
  const t = translator(pt),
    valid = !!date && date >= today && date.length === 10;
  const plan = valid ? (calendar[date] ?? emptyDay(x, date)) : null;
  const selected =
    plan?.meals.filter((m) => slots.includes(m.i) && !m.eaten && m.id !== id) ??
    [];
  const replace = selected.some((m) => m.id >= 0);
  return (
    <div className="add-recipe">
      <div>
        <Plate id={id} />
        <strong>{t(recipes[id].title)}</strong>
      </div>
      {blocked && (
        <small>
          {pt ? "1 porção base por refeição" : "1 standard serving per meal"}
        </small>
      )}
      <label>
        {pt ? "Dia" : "Day"}
        <DateField
          label={pt ? "Dia" : "Day"}
          pt={pt}
          min={today}
          value={date}
          onChange={(v) => {
            if (v !== date) {
              setDate(v);
              pick([]);
            }
          }}
        />
      </label>
      {!valid && (
        <p role="alert">
          {pt
            ? "Escolha hoje ou uma data futura."
            : "Choose today or a future date."}
        </p>
      )}
      <fieldset>
        <legend>{pt ? "Refeições" : "Meals"}</legend>
        {plan?.meals.map((m) => (
          <label key={m.i}>
            <Checkbox
              disabled={m.eaten || m.id === id}
              checked={slots.includes(m.i)}
              onChange={(e) =>
                pick(
                  e.target.checked
                    ? [...slots, m.i]
                    : slots.filter((i) => i !== m.i),
                )
              }
            />
            <span>
              {t(labels[m.i])}
              {m.time && " · " + m.time}
              {m.id >= 0 && (
                <small>
                  {t(recipes[m.id].title)}
                  {m.eaten ? (pt ? " · Consumido" : " · Eaten") : ""}
                </small>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {replace && (
        <p role="alert">
          {pt
            ? "Os pratos marcados serão substituídos."
            : "Selected meals will be replaced."}
        </p>
      )}
      <DialogActions className="identity-actions">
        <Button variant="secondary" className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </Button>
        <Button
          disabled={!selected.length}
          onClick={() => {
            if (plan && selected.length)
              save(
                date,
                selected.reduce(
                  (next, m) => editMeal(next, m.i, id, blocked),
                  plan,
                ),
              );
          }}
        >
          {replace ? (pt ? "Substituir" : "Replace") : pt ? "Adicionar" : "Add"}
          {selected.length > 0 ? " · " + selected.length : ""}
        </Button>
      </DialogActions>
    </div>
  );
}
