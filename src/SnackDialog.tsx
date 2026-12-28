import { inMacroOrder } from "./macroLegend";
import { Quantity } from "./Quantity";

import { AccordionRow, SegmentedChoice } from "./ui";
import { useMemo, useState } from "react";
import { Plate } from "./Plate";
import { Checkbox, Button, DialogActions, Select } from "./ui";
import { allRecipes as recipes } from "./food";
import { sum, labels, type Profile } from "./plan";
import { translator } from "./i18n";
import { quickSnacks, snackPlans, snackSlots } from "./snacks";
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
  const current = sum(plan.meals);
  const [adjust, setAdjust] = useState(current[0] > target[0] - 60);
  const [quick, setQuick] = useState(false);
  const matches = useMemo(
    () => snackPlans(plan, x, target, favs, slot, adjust),
    [plan, x, target, favs, slot, adjust],
  );
  const light = useMemo(
    () => quickSnacks(plan, x, target, slot, adjust),
    [plan, x, target, slot, adjust],
  );
  const showQuick = quick || !matches.length;
  const ideas = showQuick ? light : matches;
  const selected = ideas[index] ?? ideas[0];
  return (
    <div className="balance snacks">
      {slots.length > 0 && plan.meals.some((m) => m.id >= 0 && !m.eaten) && (
        <label className="snack-adjust">
          <Checkbox
            checked={adjust}
            onChange={(e) => {
              setAdjust(e.target.checked);
              pick(0);
            }}
          />
          {pt
            ? "Ajustar também as porções não consumidas"
            : "Also adjust uneaten portions"}
        </label>
      )}
      {!!matches.length && !!light.length && (
        <SegmentedChoice<boolean>
          label={pt ? "Tipo de lanche" : "Snack type"}
          options={[
            [false, pt ? "Por meta" : "Macro match"],
            [true, pt ? "Lanches rápidos" : "Quick snacks"],
          ]}
          value={quick}
          onChange={(v) => {
            setQuick(v);
            pick(0);
          }}
        />
      )}
      {!selected ? (
        <p role="status">
          {!slots.length
            ? pt
              ? "Todos os lanches já estão ocupados."
              : "All snack slots are taken."
            : pt
              ? "Nenhum lanche cabe nas metas restantes. Revise as porções ou escolha uma refeição extra."
              : "No snack fits the remaining targets. Review portions or choose an extra meal."}
        </p>
      ) : (
        <>
          <Select
            aria-label={pt ? "Horário do lanche" : "Snack slot"}
            value={slot}
            onValueChange={(value) => {
              choose(Number(value));
              pick(0);
            }}
          >
            {slots.map((i) => (
              <option key={i} value={i}>
                {t(labels[i])}
              </option>
            ))}
          </Select>
          <div className={showQuick ? "quick-snacks" : "snack-matches"}>
            {ideas.map((idea, j) => (
              <button
                className="snack-option"
                key={idea.id}
                aria-pressed={selected === idea}
                onClick={() => pick(j)}
              >
                <Plate id={idea.id} />
                <span>
                  {t(recipes[idea.id].title)}
                  {showQuick && (
                    <small>{Object.values(idea.ingredients)[0]} g</small>
                  )}
                  <small>
                    {inMacroOrder(idea.total, (v, k) => (
                      <b key={k} data-nutrient={k}>
                        {Math.round(v)}
                        {[" kcal", "g P", "g C", pt ? "g G" : "g F"][k]}
                      </b>
                    ))}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <AccordionRow
            label={<>{pt ? "Ingredientes da porção" : "Serving ingredients"}</>}
          >
            {Object.entries(selected.ingredients).map(([name, v]) => (
              <div className="spread" key={name}>
                {t(name)}
                <b>
                  <Quantity food={name} grams={v} pt={pt} />
                </b>
              </div>
            ))}
          </AccordionRow>
          {adjust &&
            selected.plan.meals.map((m) => {
              const old = plan.meals.find((v) => v.i === m.i);
              if (
                m.i === slot ||
                !old ||
                m.id < 0 ||
                m.eaten ||
                JSON.stringify(old.ingredients) ===
                  JSON.stringify(m.ingredients)
              )
                return null;
              return (
                <AccordionRow
                  key={m.i}
                  label={
                    <>
                      {t(recipes[m.id].title)}
                      <small>
                        {Math.round(old.total[0])} → {Math.round(m.total[0])}{" "}
                        kcal
                      </small>
                    </>
                  }
                >
                  {Object.entries(m.ingredients).map(([key, v]) => (
                    <div className="spread" key={key}>
                      {t(key)}
                      <b>
                        <Quantity
                          food={key}
                          grams={v}
                          previous={old.ingredients[key]}
                          pt={pt}
                        />
                      </b>
                    </div>
                  ))}
                </AccordionRow>
              );
            })}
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
              {inMacroOrder(
                ["kcal", t("Proteínas"), t("Carboidratos"), t("Gorduras")],
                (label, i) => (
                  <tr key={label}>
                    <th data-nutrient={i}>{label}</th>
                    {[current[i], selected.after[i], target[i]].map((v, k) => (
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
        <Button variant="secondary" className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </Button>
        {selected && (
          <Button onClick={() => save(selected.plan)}>
            {adjust
              ? pt
                ? "Adicionar e ajustar"
                : "Add and adjust"
              : pt
                ? "Adicionar lanche"
                : "Add snack"}
          </Button>
        )}
      </DialogActions>
    </div>
  );
}
