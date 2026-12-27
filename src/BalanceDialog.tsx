import { inMacroOrder } from "./macroLegend";
import { HelpNote } from "./ui";
import { Quantity } from "./Quantity";

import { AccordionRow } from "./ui";
import { useState, useMemo } from "react";
import { balance } from "./balance";
import { sum, type Profile, labels } from "./plan";
import { allRecipes as recipes } from "./food";
import { translator } from "./i18n";
import {
  InfoButton,
  Segmented,
  ToggleButton,
  Button,
  DialogActions,
} from "./ui";
import type { Schedule } from "./calendar";
export function BalanceDialog({
  pt,
  plan,
  x,
  target,
  swap,
  favs,
  close,
  save,
}: {
  pt: boolean;
  plan: Schedule;
  x: Profile;
  target: number[];
  swap: boolean;
  favs: number[];
  close: () => void;
  save: (plan: Schedule) => void;
}) {
  const t = translator(pt);
  const [proportional, scaleOnly] = useState(false);
  const valid =
    target.every((v) => Number.isFinite(v) && v > 0) &&
    target[0] >= 1200 &&
    target[0] <= 4000;
  const next = useMemo(
    () => (valid ? balance(plan, x, target, swap, favs, proportional) : plan),
    [plan, x, valid, swap, favs, proportional, ...target],
  );
  const before = sum(plan.meals),
    after = sum(next.meals);
  const names = ["kcal", t("Proteínas"), t("Carboidratos"), t("Gorduras")];
  const reason = !valid
    ? pt
      ? "Complete o perfil nutricional para calcular as metas."
      : "Complete your nutrition profile to calculate targets."
    : next !== plan
      ? ""
      : plan.meals.every((m) => m.id < 0 || m.eaten)
        ? pt
          ? "Adicione uma refeição ainda não consumida."
          : "Add a meal you haven’t eaten yet."
        : before.every((n, i) => Math.round(n) === Math.round(target[i]))
          ? pt
            ? "As metas já foram atingidas."
            : "Your targets are already met."
          : proportional
            ? pt
              ? "As porções atuais já são a melhor opção. Tente Ingredientes."
              : "Portions can’t improve this plan. Try Ingredients."
            : pt
              ? "Não há ajuste melhor. Tente trocar um prato."
              : "No closer match. Try swapping a meal.";
  return (
    <div className="balance">
      {!swap && (
        <>
          <Segmented
            fullWidth
            aria-label={pt ? "Como ajustar" : "Adjustment method"}
            uiSize="sm"
          >
            <ToggleButton
              aria-pressed={!proportional}
              onClick={() => scaleOnly(false)}
            >
              {pt ? "Ingredientes" : "Ingredients"}
            </ToggleButton>
            <ToggleButton
              aria-pressed={proportional}
              onClick={() => scaleOnly(true)}
            >
              {pt ? "Só porções" : "Portions only"}
            </ToggleButton>
          </Segmented>
          <p>
            {proportional
              ? pt
                ? "Mantém a proporção dos ingredientes de cada prato."
                : "Keep ingredient ratios within each dish."
              : pt
                ? "Ajusta os gramas de cada ingrediente sem trocar os pratos."
                : "Adjust ingredient weights without changing dishes."}
          </p>
        </>
      )}
      {valid && (
        <>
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
              {inMacroOrder(names, (n, i) => (
                <tr key={n}>
                  <th data-nutrient={i}>{n}</th>
                  {[before, after, target].map((a, j) => (
                    <td key={j}>
                      {Math.round(a[i])}
                      {i ? " g" : ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {plan.meals.some((m) => m.id < 0) && (
            <p>
              {pt
                ? "Os horários vazios continuarão livres."
                : "Empty slots will stay open."}
            </p>
          )}
          {next === plan ? (
            <p>
              {before.every((n, i) => Math.round(n) === Math.round(target[i]))
                ? pt
                  ? "Os totais já batem com a meta."
                  : "Totals already match the target."
                : pt
                  ? "Não encontramos uma combinação mais próxima."
                  : "No closer match found."}
            </p>
          ) : (
            next.meals.map((m, i) => {
              const old = plan.meals[i];
              if (
                m.id < 0 ||
                m.eaten ||
                JSON.stringify(m.ingredients) ===
                  JSON.stringify(old.ingredients)
              )
                return null;
              return (
                <AccordionRow
                  key={m.i}
                  label={
                    <>
                      {t(labels[m.i])} ·{" "}
                      {old.id !== m.id ? t(recipes[old.id].title) + " → " : ""}
                      {t(recipes[m.id].title)}
                      <small>
                        {Math.round(old.total[0])} → {Math.round(m.total[0])}{" "}
                        kcal
                      </small>
                    </>
                  }
                >
                  {Object.entries(m.ingredients).map(([k, v]) => (
                    <div className="spread" key={k}>
                      {t(k)}
                      <b>
                        <Quantity
                          food={k}
                          grams={v}
                          previous={old.ingredients[k]}
                          pt={pt}
                        />
                      </b>
                    </div>
                  ))}
                </AccordionRow>
              );
            })
          )}
        </>
      )}
      {reason && (
        <div className="balance-help" title={reason}>
          <InfoButton
            pt={pt}
            label={pt ? "Por que não posso aplicar?" : "Why can’t I apply?"}
          >
            <p>{reason}</p>
            {valid && (
              <HelpNote title={pt ? "Atual → Meta" : "Current → Target"}>
                {inMacroOrder(names, (name, i) => (
                  <div key={name}>
                    {name} · {Math.round(before[i])} → {Math.round(target[i])}{" "}
                    {i ? "g" : "kcal"}
                  </div>
                ))}
              </HelpNote>
            )}
            <p>
              {pt
                ? "Ingredientes ajusta os pesos separadamente. Só porções mantém as proporções. Refeições consumidas ficam intactas."
                : "Ingredients adjusts each weight independently. Portions only keeps the same ratios. Eaten meals stay unchanged."}
            </p>
          </InfoButton>
          <span role="status" id="balance-help">
            {reason}
          </span>
        </div>
      )}
      <DialogActions>
        <Button variant="secondary" className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </Button>
        <Button
          disabled={!!reason}
          aria-describedby={reason ? "balance-help" : undefined}
          title={reason || undefined}
          onClick={() => save(next)}
        >
          {swap
            ? pt
              ? "Aplicar trocas"
              : "Apply swaps"
            : pt
              ? "Ajustar porções"
              : "Apply portions"}
        </Button>
      </DialogActions>
    </div>
  );
}
