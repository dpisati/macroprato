import { useState } from "react";
import { DialogActions, Button, Checkbox } from "./ui";
import { Plate } from "./Plate";
import { recipes } from "./food";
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
  resolve,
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
  resolve: () => void;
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
      {blocked ? (
        <>
          <p>
            {pt
              ? "Revise o perfil antes de ajustar porções."
              : "Review your profile before adjusting portions."}
          </p>
          <Button onClick={resolve}>{pt ? "Meu plano" : "My plan"}</Button>
        </>
      ) : (
        <>
          <label>
            {pt ? "Dia" : "Day"}
            <input
              type="date"
              min={today}
              max="9999-12-31"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                pick([]);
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
            <button className="cancel" onClick={close}>
              {pt ? "Cancelar" : "Cancel"}
            </button>
            <Button
              disabled={!selected.length}
              onClick={() => {
                if (plan && selected.length)
                  save(
                    date,
                    selected.reduce((next, m) => editMeal(next, m.i, id), plan),
                  );
              }}
            >
              {replace
                ? pt
                  ? "Substituir"
                  : "Replace"
                : pt
                  ? "Adicionar"
                  : "Add"}
              {selected.length > 0 ? " · " + selected.length : ""}
            </Button>
          </DialogActions>
        </>
      )}
    </div>
  );
}
