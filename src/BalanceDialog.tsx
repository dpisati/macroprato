import { useState, useMemo } from "react";
import { balance } from "./balance";
import { sum, type Profile, labels } from "./plan";
import { recipes } from "./food";
import { translator } from "./i18n";
import { Button, DialogActions, ControlGroup, Input } from "./ui";
import type { Schedule } from "./calendar";
export function BalanceDialog({
  pt,
  plan,
  x,
  manual,
  past,
  swap,
  favs,
  close,
  save,
}: {
  pt: boolean;
  plan: Schedule;
  x: Profile;
  manual: boolean;
  past: boolean;
  swap: boolean;
  favs: number[];
  close: () => void;
  save: (plan: Schedule) => void;
}) {
  const t = translator(pt);
  const [grams, setGrams] = useState(["", "", ""]);
  const [p, c, f] = grams.map((v) => Number(v.replace(",", ".")));
  const target = manual ? [4 * p + 4 * c + 9 * f, p, c, f] : plan.target;
  const valid =
    target.every((v) => Number.isFinite(v) && v > 0) &&
    target[0] >= 1200 &&
    target[0] <= 4000;
  const next = useMemo(
    () => (valid ? balance(plan, x, target, swap, favs) : plan),
    [plan, x, valid, swap, favs, ...target],
  );
  const before = sum(plan.meals),
    after = sum(next.meals);
  const names = ["kcal", t("Proteínas"), t("Carboidratos"), t("Gorduras")];
  return (
    <div className="balance">
      {manual && (
        <>
          <p>
            {pt
              ? "Informe suas metas diárias em gramas."
              : "Enter your daily targets in grams."}
          </p>
          <ControlGroup uiSize="sm" className="macro-inputs">
            {grams.map((v, i) => (
              <label key={i}>
                {names[i + 1]}
                <Input
                  inputMode="decimal"
                  value={v}
                  onChange={(e) =>
                    setGrams(
                      grams.map((g, j) => (j === i ? e.target.value : g)),
                    )
                  }
                />
              </label>
            ))}
          </ControlGroup>
          {!valid && grams.every(Boolean) && (
            <p role="alert">
              {pt
                ? "Revise suas metas. Faixa do app de 1.200 a 4.000 kcal."
                : "Check targets. The app supports 1,200 to 4,000 kcal."}
            </p>
          )}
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
              {names.map((n, i) => (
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
          {next === plan ? (
            <p>
              {pt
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
                <details key={m.i}>
                  <summary>
                    {t(labels[m.i])} ·{" "}
                    {old.id !== m.id ? t(recipes[old.id].title) + " → " : ""}
                    {t(recipes[m.id].title)}
                  </summary>
                  {Object.entries(m.ingredients).map(([k, v]) => (
                    <div className="spread" key={k}>
                      {t(k)}
                      <b>
                        {old.ingredients[k] ? old.ingredients[k] + " → " : ""}
                        {v} g
                      </b>
                    </div>
                  ))}
                </details>
              );
            })
          )}
        </>
      )}
      {past && (
        <p>
          {pt
            ? "Prévia para consulta. O histórico está preservado."
            : "Preview only. Past meals are preserved."}
        </p>
      )}
      <DialogActions>
        <button className="cancel" onClick={close}>
          {pt ? "Cancelar" : "Cancel"}
        </button>
        <Button
          disabled={past || !valid || next === plan}
          onClick={() => save(next)}
        >
          {pt ? "Aplicar" : "Apply"}
        </Button>
      </DialogActions>
    </div>
  );
}
