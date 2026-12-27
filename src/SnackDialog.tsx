import { useMemo, useState } from "react";
import { Plate } from "./Plate";
import { Button, DialogActions, Select } from "./ui";
import { recipes } from "./food";
import { labels, type Profile } from "./plan";
import { translator } from "./i18n";
import { snackIdeas, snackSlots, addSnack } from "./snacks";
import type { Schedule } from "./calendar";
export function SnackDialog({
  pt,
  x,
  plan,
  target,
  favs,
  close,
  save,
}: {
  pt: boolean;
  x: Profile;
  plan: Schedule;
  target: number[];
  favs: number[];
  close: () => void;
  save: (plan: Schedule) => void;
}) {
  const t = translator(pt),
    slots = snackSlots(plan);
  const [slot, choose] = useState(slots[0]),
    [index, pick] = useState(0);
  const ideas = useMemo(
    () => snackIdeas(plan, x, target, favs),
    [plan, x, favs, target],
  );
  const selected = ideas[index];
  return (
    <div className="balance snacks">
      {!selected ? (
        <p role="status">
          {!slots.length
            ? pt
              ? "Todos os lanches já estão ocupados."
              : "All snack slots are taken."
            : pt
              ? "Nenhum lanche disponível aproxima o dia das metas dentro das calorias restantes."
              : "No available snack improves the match within the remaining calories."}
        </p>
      ) : (
        <>
          <Select
            aria-label={pt ? "Horário do lanche" : "Snack slot"}
            value={slot}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {slots.map((i) => (
              <option key={i} value={i}>
                {t(labels[i])}
              </option>
            ))}
          </Select>
          {ideas.map((idea, j) => (
            <button
              className="snack-option"
              key={idea.id}
              aria-pressed={index === j}
              onClick={() => pick(j)}
            >
              <Plate id={idea.id} />
              <span>
                {t(recipes[idea.id].title)}
                <small>
                  {idea.total.map((v, k) => (
                    <b key={k} data-nutrient={k}>
                      {Math.round(v)}
                      {[" kcal", "g P", "g C", pt ? "g G" : "g F"][k]}
                    </b>
                  ))}
                </small>
              </span>
            </button>
          ))}
          <details>
            <summary>
              {pt ? "Ingredientes da porção" : "Serving ingredients"}
            </summary>
            {Object.entries(selected.ingredients).map(([name, v]) => (
              <div className="spread" key={name}>
                {t(name)}
                <b>{v} g</b>
              </div>
            ))}
          </details>
          <table>
            <thead>
              <tr>
                <th />
                <th>{pt ? "Atual" : "Now"}</th>
                <th>{pt ? "Novo" : "New"}</th>
                <th>{pt ? "Meta" : "Target"}</th>
              </tr>
            </thead>
            <tbody>
              {["kcal", t("Proteínas"), t("Carboidratos"), t("Gorduras")].map(
                (label, i) => (
                  <tr key={label}>
                    <th data-nutrient={i}>{label}</th>
                    {[
                      selected.after[i] - selected.total[i],
                      selected.after[i],
                      target[i],
                    ].map((v, k) => (
                      <td key={k}>
                        {Math.round(v)}
                        {i ? " g" : ""}
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </>
      )}
      <DialogActions>
        <button className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </button>
        {selected && (
          <Button onClick={() => save(addSnack(plan, slot, selected))}>
            {pt ? "Adicionar lanche" : "Add snack"}
          </Button>
        )}
      </DialogActions>
    </div>
  );
}
